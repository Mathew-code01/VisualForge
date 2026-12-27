import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { createApp } from "../server/index.js";
import { createArchiveBackupHandlers } from "../server/functions/archiveBackups.js";

const testEnv = {
  INTERNET_ARCHIVE_ACCESS_KEY: "test-access",
  INTERNET_ARCHIVE_SECRET_KEY: "test-secret",
  INTERNET_ARCHIVE_ENABLED: "true",
  INTERNET_ARCHIVE_COMMERCIAL_USE_CONFIRMED: "true",
  INTERNET_ARCHIVE_PLAYBACK_ENABLED: "true",
};

function createFakeDb(initialVideos = []) {
  const collections = new Map([
    ["videos", new Map(initialVideos.map(({ id, data }) => [id, data]))],
    ["archiveBackupJobs", new Map()],
  ]);

  function reference(name, id) {
    return {
      collectionName: name,
      id,
      async get() {
        const data = collections.get(name).get(id);
        return { exists: data !== undefined, data: () => data };
      },
      async update(updates) {
        const records = collections.get(name);
        records.set(id, { ...records.get(id), ...updates });
      },
    };
  }

  return {
    collections,
    collection(name) {
      const records = collections.get(name);
      return {
        doc: (id) => reference(name, id),
        orderBy() {
          return {
            async get() {
              return {
                docs: Array.from(records, ([id, data]) => ({
                  id,
                  ref: reference(name, id),
                  data: () => data,
                })),
              };
            },
          };
        },
        async get() {
          return {
            docs: Array.from(records, ([id, data]) => ({
              id,
              ref: reference(name, id),
              data: () => data,
            })),
          };
        },
      };
    },
    async runTransaction(callback) {
      const writes = [];
      const result = await callback({
        async get(ref) {
          const data = collections.get(ref.collectionName).get(ref.id);
          return { exists: data !== undefined, data: () => data };
        },
        set(ref, data) {
          writes.push({ type: "set", ref, data });
        },
        update(ref, data) {
          writes.push({ type: "update", ref, data });
        },
      });
      for (const write of writes) {
        const records = collections.get(write.ref.collectionName);
        const previous = records.get(write.ref.id) || {};
        records.set(
          write.ref.id,
          write.type === "set" ? write.data : { ...previous, ...write.data }
        );
      }
      return result;
    },
  };
}

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function requestFor(videoId, uploadSessionId, file) {
  return {
    params: { videoId },
    file,
    get: (name) =>
      name.toLowerCase() === "x-archive-upload-session" ? uploadSessionId : "",
  };
}

function syntheticMp4() {
  return Buffer.concat([
    Buffer.from([0, 0, 0, 24]),
    Buffer.from("ftypisom"),
    Buffer.alloc(8),
  ]);
}

async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail("Timed out waiting for the Archive.org job state.");
}

test("Archive.org feature does not require Firebase Storage configuration", async () => {
  const db = createFakeDb([
    { id: "video-1", data: { title: "Existing", url: "https://vimeo.com/1" } },
  ]);
  const handlers = createArchiveBackupHandlers({ db, env: testEnv });
  const response = responseRecorder();
  await handlers.status({}, response);
  assert.equal(response.body.enabled, true);
  assert.equal(response.body.configured, true);
});

test("upload start updates the existing video and prevents duplicate active jobs", async () => {
  const db = createFakeDb([
    {
      id: "video-123",
      data: {
        title: "Existing video",
        description: "Keep the original description",
        platform: "vimeo",
        url: "https://vimeo.com/123",
        category: "Work",
        featured: true,
      },
    },
  ]);
  const handlers = createArchiveBackupHandlers({ db, env: testEnv });
  const req = {
    params: { videoId: "video-123" },
    body: { originalFilename: "film.mp4", size: 3, mimeType: "video/mp4" },
  };

  const first = responseRecorder();
  await handlers.beginUpload(req, first);
  assert.equal(first.statusCode, 201);
  assert.equal(first.body.status, "uploading");

  const second = responseRecorder();
  await handlers.beginUpload(req, second);
  assert.equal(second.statusCode, 409);
  assert.equal(db.collections.get("archiveBackupJobs").size, 1);

  const video = db.collections.get("videos").get("video-123");
  const job = db.collections.get("archiveBackupJobs").get("video-123");
  assert.equal(video.description, "Keep the original description");
  assert.equal(video.category, "Work");
  assert.equal(video.featured, true);
  assert.equal(video.archiveBackup.status, "uploading");
  assert.equal(video.archiveBackup.stage, "transfer");
  assert.equal(video.playback.primaryProvider, "vimeo");
  assert.equal(job.originalFilename, "film.mp4");
  assert.equal("storagePath" in job, false);
});

test("authenticated multipart source is streamed to Archive.org and only marked ready after verification", async () => {
  const db = createFakeDb([
    {
      id: "video-stream",
      data: {
        title: "Synthetic test clip",
        description: "Test metadata",
        platform: "publitio",
        url: "https://media.example/video.mp4",
        category: "Work",
      },
    },
  ]);
  const bytes = syntheticMp4();
  const checksum = createHash("md5").update(bytes).digest("hex");
  let streamedContent = null;
  const archiveClient = {
    async upload(options) {
      const chunks = [];
      for await (const chunk of options.sourceFile.createReadStream()) chunks.push(chunk);
      streamedContent = Buffer.concat(chunks);
      options.onProgress(streamedContent.length);
      assert.equal(options.filename, "synthetic.mp4");
      assert.equal(options.size, bytes.length);
    },
    async verify(options) {
      assert.equal(options.expectedSize, bytes.length);
      assert.equal(options.expectedChecksum, checksum);
      return {
        ready: true,
        status: "ready",
        filename: "synthetic.mp4",
        playbackUrl: "https://archive.org/download/gamepoint-video-video-stream/synthetic.mp4",
        itemUrl: "https://archive.org/details/gamepoint-video-video-stream",
        size: bytes.length,
        mimeType: "video/mp4",
        checksum: options.expectedChecksum,
      };
    },
  };
  const handlers = createArchiveBackupHandlers({ db, env: testEnv, archiveClient });
  const app = createApp({
    authMiddleware(req, res, next) {
      if (req.headers.authorization === "Bearer test-admin") return next();
      return res.status(401).json({ success: false, error: "Unauthorized" });
    },
    archiveBackupHandlers: handlers,
  });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const startResponse = await fetch(`${baseUrl}/api/admin/archive/backups/video-stream/start`, {
      method: "POST",
      headers: {
        Authorization: "Bearer test-admin",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        originalFilename: "synthetic.mp4",
        size: bytes.length,
        mimeType: "video/mp4",
      }),
    });
    assert.equal(startResponse.status, 201);
    const { uploadSessionId } = await startResponse.json();

    const form = new FormData();
    form.append("file", new Blob([bytes], { type: "video/mp4" }), "synthetic.mp4");
    const sourceResponse = await fetch(`${baseUrl}/api/admin/archive/backups/video-stream/source`, {
      method: "POST",
      headers: {
        Authorization: "Bearer test-admin",
        "X-Archive-Upload-Session": uploadSessionId,
      },
      body: form,
    });
    assert.equal(sourceResponse.status, 202);
    assert.equal((await sourceResponse.json()).stage, "archive_upload");
    await waitFor(
      () => db.collections.get("archiveBackupJobs").get("video-stream")?.status === "ready"
    );

    const video = db.collections.get("videos").get("video-stream");
    assert.deepEqual(streamedContent, bytes);
    assert.equal(video.archiveBackup.status, "ready");
    assert.equal(video.archiveBackup.originalFilename, "synthetic.mp4");
    assert.equal(video.archiveBackup.checksum, checksum);
    assert.equal(video.playback.fallbackEnabled, true);
    assert.equal(video.category, "Work");
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});

test("failed direct uploads clean their temporary source and require reselection", async (context) => {
  const db = createFakeDb([
    { id: "video-fail", data: { title: "Retry", platform: "vimeo", url: "https://vimeo.com/5" } },
  ]);
  let uploadAttempts = 0;
  const handlers = createArchiveBackupHandlers({
    db,
    env: testEnv,
    archiveClient: {
      async upload() {
        uploadAttempts += 1;
        if (uploadAttempts === 1) throw new Error("Archive transfer rejected");
      },
      async verify(options) {
        return {
          ready: true,
          status: "ready",
          filename: "retry.mp4",
          playbackUrl: "https://archive.org/download/gamepoint-video-video-fail/retry.mp4",
          itemUrl: "https://archive.org/details/gamepoint-video-video-fail",
          size: options.expectedSize,
          mimeType: "video/mp4",
          checksum: options.expectedChecksum,
        };
      },
    },
  });
  const start = responseRecorder();
  await handlers.beginUpload(
    {
      params: { videoId: "video-fail" },
      body: { originalFilename: "retry.mp4", size: syntheticMp4().length, mimeType: "video/mp4" },
    },
    start
  );
  const dir = await mkdtemp(path.join(tmpdir(), "visualforge-archive-test-"));
  context.after(() => rm(dir, { recursive: true, force: true }));
  const sourcePath = path.join(dir, "source");
  const bytes = syntheticMp4();
  await writeFile(sourcePath, bytes);
  const response = responseRecorder();
  await handlers.receiveUpload(
    requestFor("video-fail", start.body.uploadSessionId, {
      path: sourcePath,
      originalname: "retry.mp4",
      mimetype: "video/mp4",
      size: bytes.length,
    }),
    response
  );
  await waitFor(
    () => db.collections.get("archiveBackupJobs").get("video-fail")?.status === "failed"
  );
  await assert.rejects(stat(sourcePath), { code: "ENOENT" });

  const retry = responseRecorder();
  await handlers.retry({ params: { videoId: "video-fail" } }, retry);
  assert.equal(retry.statusCode, 409);
  assert.match(retry.body.error, /select the original/i);
  assert.equal(db.collections.get("videos").get("video-fail").archiveBackup.status, "failed");

  const secondStart = responseRecorder();
  await handlers.beginUpload(
    {
      params: { videoId: "video-fail" },
      body: { originalFilename: "retry.mp4", size: bytes.length, mimeType: "video/mp4" },
    },
    secondStart
  );
  const secondPath = path.join(dir, "reselected-source");
  await writeFile(secondPath, bytes);
  const secondResponse = responseRecorder();
  await handlers.receiveUpload(
    requestFor("video-fail", secondStart.body.uploadSessionId, {
      path: secondPath,
      originalname: "retry.mp4",
      mimetype: "video/mp4",
      size: bytes.length,
    }),
    secondResponse
  );
  await waitFor(
    () => db.collections.get("archiveBackupJobs").get("video-fail")?.status === "ready"
  );
  assert.equal(uploadAttempts, 2);
  assert.equal(db.collections.get("videos").get("video-fail").archiveBackup.status, "ready");
});

test("expired browser-to-Render transfers are marked interrupted and need a new source", async () => {
  let currentTime = 1000;
  const db = createFakeDb([
    { id: "video-interrupt", data: { title: "Interrupted", platform: "publitio", url: "https://media.example/v.mp4" } },
  ]);
  const handlers = createArchiveBackupHandlers({
    db,
    env: testEnv,
    now: () => currentTime,
  });
  const started = responseRecorder();
  await handlers.beginUpload(
    {
      params: { videoId: "video-interrupt" },
      body: { originalFilename: "clip.mp4", size: 3, mimeType: "video/mp4" },
    },
    started
  );
  currentTime += 3 * 60 * 1000;
  const listed = responseRecorder();
  await handlers.list({}, listed);
  assert.equal(listed.body.videos[0].status, "failed");
  assert.equal(listed.body.videos[0].requiresManualSource, true);
  assert.match(listed.body.videos[0].archiveBackup.lastError, /interrupted/i);
});

test("admin backup APIs require authentication", async () => {
  const noOp = (_req, res) => res.json({ success: true });
  const app = createApp({
    authMiddleware(req, res, next) {
      if (req.headers.authorization === "Bearer test-admin") return next();
      return res.status(401).json({ success: false, error: "Unauthorized" });
    },
    archiveBackupHandlers: {
      status: noOp,
      list: noOp,
      beginUpload: noOp,
      transferHeartbeat: (_req, _res, next) => next(),
      receiveUpload: noOp,
      failTransfer: noOp,
      retry: noOp,
      recordPlayback: noOp,
    },
  });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  try {
    const denied = await fetch(
      `http://127.0.0.1:${server.address().port}/api/admin/archive/backups/video-1/start`,
      { method: "POST" }
    );
    assert.equal(denied.status, 401);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});
