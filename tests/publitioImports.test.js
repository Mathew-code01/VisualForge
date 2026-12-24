import test from "node:test";
import assert from "node:assert/strict";

import { createApp } from "../server/index.js";
import { createPublitioLibraryHandlers } from "../server/functions/publitioLibrary.js";

function createFakeDb(initialVideos = [], { failTransaction = false } = {}) {
  const videos = new Map(
    initialVideos.map(({ id, data }) => [id, structuredClone(data)])
  );
  let transactionTail = Promise.resolve();

  const collection = {
    async get() {
      return {
        docs: Array.from(videos, ([id, data]) => ({
          id,
          data: () => structuredClone(data),
        })),
      };
    },
    doc(id) {
      return { id };
    },
  };

  return {
    videos,
    collection: () => collection,
    async runTransaction(callback) {
      if (failTransaction) throw new Error("Firestore unavailable");

      const previous = transactionTail;
      let release;
      transactionTail = new Promise((resolve) => {
        release = resolve;
      });
      await previous;
      try {
        const writes = [];
        const result = await callback({
          async get(ref) {
            const data = videos.get(ref.id);
            return {
              exists: Boolean(data),
              id: ref.id,
              data: () => (data ? structuredClone(data) : undefined),
            };
          },
          create(ref, data) {
            writes.push({ id: ref.id, data });
          },
        });
        for (const write of writes) {
          if (videos.has(write.id)) throw new Error("Document already exists");
          videos.set(write.id, structuredClone(write.data));
        }
        return result;
      } finally {
        release();
      }
    },
  };
}

function videoAsset(id, overrides = {}) {
  return {
    id,
    public_id: `public-${id}`,
    title: `Film ${id}.mp4`,
    description: "From Publitio",
    tags: "one,two",
    type: "video",
    extension: "mp4",
    size: 4194304,
    width: 1920,
    height: 1080,
    duration: 12.5,
    url_preview: `https://media.publit.io/file/public-${id}.mp4`,
    url_stream: `https://media.publit.io/file/public-${id}.mp4`,
    url_short: `https://media.publit.io/file/${id}.mp4`,
    url_thumbnail: `https://media.publit.io/file/public-${id}.jpg`,
    created_at: "2026-12-01 10:00:00",
    ...overrides,
  };
}

function mockPublitioFetch({ pages = [], details = {}, onRequest } = {}) {
  return async (input) => {
    const url = new URL(input);
    onRequest?.(url);
    if (url.pathname.endsWith("/files/list")) {
      const offset = Number(url.searchParams.get("offset") || 0);
      const page = pages[offset] || { files: [], files_total: 0 };
      return Response.json({ success: true, ...page });
    }

    const assetId = decodeURIComponent(url.pathname.split("/").pop());
    const asset = details[assetId];
    return Response.json(
      asset
        ? { success: true, ...asset }
        : { success: false, error: { message: "File not found" } },
      { status: asset ? 200 : 404 }
    );
  };
}

function validMetadata(overrides = {}) {
  return {
    title: "Imported film",
    description: "Reviewed description",
    category: "Commercial",
    client: "Client",
    year: "2026",
    tags: ["brand", "film"],
    section: "work",
    placement: [{ section: "work", position: "featured" }],
    featured: false,
    order: 4,
    status: "draft",
    pageVisibility: {
      home: false,
      services: false,
      work: false,
      about: false,
      insights: false,
      contact: false,
    },
    displaySettings: {
      autoplay: true,
      muted: true,
      loop: true,
      priority: "normal",
    },
    duration: 12.5,
    resolution: "1920x1080",
    width: 1920,
    height: 1080,
    thumbnail: "https://media.publit.io/file/public-asset-0001.jpg",
    ...overrides,
  };
}

async function startTestServer({
  db = createFakeDb(),
  fetchImpl = mockPublitioFetch(),
  auth = true,
  uploadCalls = { count: 0 },
} = {}) {
  process.env.PUBLITIO_API_KEY = "test-api-key";
  process.env.PUBLITIO_API_SECRET = "test-api-secret";

  const authMiddleware = (req, res, next) => {
    if (!auth || req.headers.authorization !== "Bearer valid-admin") {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }
    req.user = { uid: "admin-test", admin: true };
    return next();
  };
  const app = createApp({
    authMiddleware,
    publitioUpload: async (_req, res) => {
      uploadCalls.count += 1;
      return res.json({ success: true });
    },
    publitioLibraryHandlers: createPublitioLibraryHandlers({
      db,
      fetchImpl,
      now: () => new Date("2026-12-24T00:00:00.000Z"),
    }),
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  return {
    db,
    uploadCalls,
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

async function postImport(baseUrl, id, metadata = validMetadata()) {
  return fetch(`${baseUrl}/api/admin/publitio/import/${id}`, {
    method: "POST",
    headers: {
      Authorization: "Bearer valid-admin",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(metadata),
  });
}

test("library sync paginates, excludes non-videos, and matches resource IDs and legacy URLs", async () => {
  const firstPage = Array.from({ length: 1000 }, (_, index) =>
    videoAsset(`vid${String(index).padStart(5, "0")}`)
  );
  const legacyAsset = videoAsset("legacy01");
  const image = videoAsset("image001", { type: "image", extension: "jpg" });
  const offsets = [];
  const fetchImpl = mockPublitioFetch({
    pages: {
      0: { files: firstPage, files_total: 1002 },
      1000: { files: [legacyAsset, image], files_total: 1002 },
    },
    onRequest(url) {
      if (url.pathname.endsWith("/files/list")) {
        offsets.push(Number(url.searchParams.get("offset")));
        assert.equal(url.searchParams.get("limit"), "1000");
        assert.equal(url.searchParams.get("filter_type"), "video");
      }
    },
  });
  const db = createFakeDb([
    {
      id: "legacy-random-document-id",
      data: {
        platform: "publitio",
        resourceId: "vid00000",
        url: "https://mathew.publit.io/file/public-vid00000.mp4",
        title: "Existing custom metadata",
      },
    },
    {
      id: "old-url-record",
      data: {
        platform: "publitio",
        resourceId: "legacy-different-id",
        url: "https://media.publit.io/file/public-legacy01.mp4",
        title: "Legacy URL match",
      },
    },
  ]);
  const server = await startTestServer({ db, fetchImpl });
  try {
    const response = await fetch(`${server.baseUrl}/api/admin/publitio/library`, {
      headers: { Authorization: "Bearer valid-admin" },
    });
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(offsets, [0, 1000]);
    assert.equal(payload.summary.totalAssets, 1001);
    assert.equal(payload.summary.integrated, 2);
    assert.equal(payload.summary.unintegrated, 999);
    assert.equal(payload.assets.find((asset) => asset.id === "vid00000").integrated, true);
    assert.equal(payload.assets.find((asset) => asset.id === "legacy01").integrated, true);
    assert.equal(payload.assets.some((asset) => asset.id === "image001"), false);
    assert.equal(
      payload.assets.some((asset) => asset.id === "vid00001" && asset.integrated),
      false
    );
  } finally {
    await server.close();
  }
});

test("import verifies an existing asset and saves the existing Firestore video schema once", async () => {
  const asset = videoAsset("asset-0001", {
    original_filename: "Original film.mp4",
    mime_type: "video/mp4",
  });
  const calls = [];
  const uploadCalls = { count: 0 };
  const fetchImpl = mockPublitioFetch({
    pages: { 0: { files: [asset], files_total: 1 } },
    details: { "asset-0001": asset },
    onRequest(url) {
      calls.push(url.pathname);
    },
  });
  const server = await startTestServer({ fetchImpl, uploadCalls });
  try {
    const response = await postImport(server.baseUrl, "asset-0001");
    const payload = await response.json();

    assert.equal(response.status, 201);
    assert.equal(payload.success, true);
    assert.equal(payload.video.resourceId, "asset-0001");
    assert.equal(payload.video.platform, "publitio");
    assert.equal(payload.video.url, asset.url_preview);
    assert.equal(payload.video.thumbnail, asset.url_thumbnail);
    assert.equal(payload.video.size, 4);
    assert.equal(payload.video.duration, 12.5);
    assert.equal(payload.video.resolution, "1920x1080");
    assert.equal(payload.video.status, "draft");
    assert.deepEqual(payload.video.placement, validMetadata().placement);
    assert.deepEqual(payload.video.pageVisibility, validMetadata().pageVisibility);
    assert.deepEqual(payload.video.displaySettings, validMetadata().displaySettings);
    assert.equal(server.db.videos.size, 1);
    assert.deepEqual(calls, ["/v1/files/show/asset-0001"]);
    assert.equal(uploadCalls.count, 0);

    const synced = await fetch(`${server.baseUrl}/api/admin/publitio/library`, {
      headers: { Authorization: "Bearer valid-admin" },
    }).then((response) => response.json());
    assert.equal(synced.summary.integrated, 1);
    assert.equal(synced.summary.unintegrated, 0);
    assert.equal(synced.assets[0].videoDocumentId, payload.videoId);
    assert.equal(server.db.videos.get(payload.videoId).title, "Imported film");
  } finally {
    await server.close();
  }
});

test("simultaneous imports are atomic and subsequent imports detect the existing asset", async () => {
  const asset = videoAsset("asset-0001");
  const server = await startTestServer({
    fetchImpl: mockPublitioFetch({ details: { "asset-0001": asset } }),
  });
  try {
    const responses = await Promise.all([
      postImport(server.baseUrl, "asset-0001"),
      postImport(server.baseUrl, "asset-0001"),
    ]);
    const statuses = responses.map((response) => response.status).sort();
    assert.deepEqual(statuses, [201, 409]);
    assert.equal(server.db.videos.size, 1);

    const retry = await postImport(server.baseUrl, "asset-0001");
    const payload = await retry.json();
    assert.equal(retry.status, 409);
    assert.equal(payload.alreadyIntegrated, true);
    assert.equal(server.db.videos.size, 1);
  } finally {
    await server.close();
  }
});

test("legacy Firestore records matched by Publitio URL cannot be imported again", async () => {
  const asset = videoAsset("asset-0001");
  const db = createFakeDb([
    {
      id: "legacy-custom-id",
      data: {
        title: "Keep these custom fields",
        platform: "publitio",
        resourceId: "older-resource-value",
        url: "https://mathew.publit.io/file/public-asset-0001.mp4",
      },
    },
  ]);
  const server = await startTestServer({
    db,
    fetchImpl: mockPublitioFetch({ details: { "asset-0001": asset } }),
  });
  try {
    const response = await postImport(server.baseUrl, "asset-0001");
    const payload = await response.json();
    assert.equal(response.status, 409);
    assert.equal(payload.videoId, "legacy-custom-id");
    assert.equal(db.videos.size, 1);
    assert.equal(db.videos.get("legacy-custom-id").title, "Keep these custom fields");
  } finally {
    await server.close();
  }
});

test("metadata validation defaults missing optional asset fields and rejects invalid category", async () => {
  const asset = videoAsset("asset-0001", {
    description: null,
    tags: null,
    duration: null,
    width: null,
    height: null,
    url_thumbnail: null,
    url_stream: null,
  });
  const server = await startTestServer({
    fetchImpl: mockPublitioFetch({ details: { "asset-0001": asset } }),
  });
  try {
    const response = await postImport(
      server.baseUrl,
      "asset-0001",
      validMetadata({
        duration: 0,
        width: 0,
        height: 0,
        resolution: "",
        thumbnail: "",
      })
    );
    const payload = await response.json();
    assert.equal(response.status, 201);
    assert.equal(payload.video.duration, 0);
    assert.equal(payload.video.resolution, "");
    assert.equal(payload.video.thumbnail, null);

    const invalid = await postImport(
      server.baseUrl,
      "asset-0001",
      validMetadata({ category: "Made up category" })
    );
    assert.equal(invalid.status, 400);
    assert.equal(server.db.videos.size, 1);
  } finally {
    await server.close();
  }
});

test("failed Firestore writes return failure and leave the Publitio asset untouched", async () => {
  const asset = videoAsset("asset-0001");
  const server = await startTestServer({
    db: createFakeDb([], { failTransaction: true }),
    fetchImpl: mockPublitioFetch({ details: { "asset-0001": asset } }),
  });
  try {
    const response = await postImport(server.baseUrl, "asset-0001");
    const payload = await response.json();
    assert.equal(response.status, 500);
    assert.equal(payload.success, false);
    assert.match(payload.error, /Firestore could not save/);
    assert.equal(server.db.videos.size, 0);
  } finally {
    await server.close();
  }
});

test("library and import endpoints reject unauthorized callers before contacting Publitio", async () => {
  let providerCalls = 0;
  const server = await startTestServer({
    auth: false,
    fetchImpl: mockPublitioFetch({
      onRequest() {
        providerCalls += 1;
      },
    }),
  });
  try {
    const sync = await fetch(`${server.baseUrl}/api/admin/publitio/library`);
    const save = await fetch(`${server.baseUrl}/api/admin/publitio/import/asset-0001`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validMetadata()),
    });
    assert.equal(sync.status, 401);
    assert.equal(save.status, 401);
    assert.equal(providerCalls, 0);
  } finally {
    await server.close();
  }
});

test("library sync retries Publitio rate limits and reports the final provider failure", async () => {
  let requests = 0;
  const fetchImpl = async () => {
    requests += 1;
    if (requests === 1) {
      return Response.json(
        { success: false, error: { message: "Too many requests" } },
        { status: 429, headers: { "Retry-After": "0" } }
      );
    }
    return Response.json({
      success: true,
      files_total: 1,
      files: [videoAsset("asset-0001")],
    });
  };
  const server = await startTestServer({ fetchImpl });
  try {
    const response = await fetch(`${server.baseUrl}/api/admin/publitio/library`, {
      headers: { Authorization: "Bearer valid-admin" },
    });
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(requests, 2);
    assert.equal(payload.summary.totalAssets, 1);
  } finally {
    await server.close();
  }
});

test("invalid or inaccessible assets cannot be imported", async () => {
  const server = await startTestServer({
    fetchImpl: mockPublitioFetch(),
  });
  try {
    const invalidId = await postImport(server.baseUrl, "ab");
    const missingAsset = await postImport(server.baseUrl, "missing1");
    assert.equal(invalidId.status, 400);
    assert.equal(missingAsset.status, 404);
    assert.equal(server.db.videos.size, 0);
  } finally {
    await server.close();
  }
});
