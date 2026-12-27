import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createReadStream } from "node:fs";
import {
  archiveFeatureState,
  createArchiveItemIdentifier,
  createInternetArchiveClient,
  sanitizeArchiveFilename,
} from "../server/functions/internetArchive.js";

const env = {
  INTERNET_ARCHIVE_ACCESS_KEY: "test-access",
  INTERNET_ARCHIVE_SECRET_KEY: "test-secret",
};

test("archive feature stays gated until explicit confirmations and credentials exist", () => {
  assert.equal(archiveFeatureState(env).enabled, false);
  assert.equal(
    archiveFeatureState({
      ...env,
      INTERNET_ARCHIVE_ENABLED: "true",
      INTERNET_ARCHIVE_COMMERCIAL_USE_CONFIRMED: "true",
      INTERNET_ARCHIVE_PLAYBACK_ENABLED: "true",
    }).playbackEnabled,
    true
  );
  assert.equal(createArchiveItemIdentifier("Video / 1"), "gamepoint-video-video-1");
  assert.equal(sanitizeArchiveFilename("../private\\movie.mp4"), ".._private_movie.mp4");
});

test("single-object upload uses LOW auth, IA movie metadata, and follows HTTPS redirects", async () => {
  const calls = [];
  const client = createInternetArchiveClient({
    env,
    transport: async (url, options) => {
      calls.push({ url, ...options });
      if (options.method === "HEAD") return { status: 404, headers: {}, body: "" };
      if (calls.filter((call) => call.method === "PUT").length === 1) {
        return {
          status: 307,
          headers: { location: "https://s3.us.archive.org/redirected" },
          body: "",
        };
      }
      return { status: 201, headers: {}, body: "" };
    },
  });

  await client.upload({
    itemIdentifier: "gamepoint-video-a1",
    filename: "Original film.mp4",
    mimeType: "video/mp4",
    title: "Original title",
    description: "Original description",
    size: 3,
    sourceFile: { createReadStream: () => { throw new Error("mock stream should not be read"); } },
  });

  const putCalls = calls.filter((call) => call.method === "PUT");
  assert.equal(putCalls.length, 2);
  assert.equal(putCalls[0].headers.Authorization, "LOW test-access:test-secret");
  assert.equal(putCalls[1].headers.Authorization, "LOW test-access:test-secret");
  assert.equal(putCalls[0].headers["x-archive-meta-mediatype"], "movies");
  assert.equal(putCalls[0].headers["x-archive-meta-title"], "uri(Original%20title)");
  assert.equal(putCalls[0].headers["Content-Type"], "video/mp4");
  assert.equal(putCalls[0].contentLength, 3);
});

test("transient IA upload failures are retried with backoff", async () => {
  let putCalls = 0;
  const delays = [];
  const client = createInternetArchiveClient({
    env,
    wait: async (delay) => delays.push(delay),
    transport: async (_url, options) => {
      if (options.method === "HEAD") return { status: 404, headers: {}, body: "" };
      putCalls += 1;
      return putCalls === 1
        ? { status: 503, headers: {}, body: "temporary outage" }
        : { status: 201, headers: {}, body: "" };
    },
  });

  test("Archive.org PUT reads a disk-backed source stream without buffering it first", async (context) => {
    const directory = await mkdtemp(path.join(tmpdir(), "visualforge-ia-stream-"));
    context.after(() => rm(directory, { recursive: true, force: true }));
    const filePath = path.join(directory, "original.mp4");
    const bytes = Buffer.alloc(256 * 1024, 42);
    await writeFile(filePath, bytes);
    let uploadedBytes = 0;
    const client = createInternetArchiveClient({
      env,
      transport: async (_url, options) => {
        if (options.method === "HEAD") return { status: 404, headers: {}, body: "" };
        for await (const chunk of options.bodyFactory()) uploadedBytes += chunk.length;
        return { status: 201, headers: {}, body: "" };
      },
    });

    await client.upload({
      itemIdentifier: "gamepoint-video-stream",
      filename: "original.mp4",
      mimeType: "video/mp4",
      title: "Original",
      description: "",
      size: bytes.length,
      sourceFile: { createReadStream: () => createReadStream(filePath) },
    });
    assert.equal(uploadedBytes, bytes.length);
  });

  await client.upload({
    itemIdentifier: "gamepoint-video-retry",
    filename: "film.mp4",
    mimeType: "video/mp4",
    title: "Retry",
    description: "",
    size: 3,
    sourceFile: { createReadStream: () => { throw new Error("mock stream should not be read"); } },
  });
  assert.equal(putCalls, 2);
  assert.deepEqual(delays, [500]);
});

test("verification-failed retries overwrite an existing object instead of skipping it", async () => {
  const methods = [];
  const client = createInternetArchiveClient({
    env,
    transport: async (_url, options) => {
      methods.push(options.method);
      if (options.method === "HEAD") return { status: 200, headers: {}, body: "" };
      return { status: 201, headers: {}, body: "" };
    },
  });

  const result = await client.upload({
    itemIdentifier: "gamepoint-video-reupload",
    filename: "film.mp4",
    mimeType: "video/mp4",
    title: "Re-upload",
    description: "",
    size: 3,
    sourceFile: { createReadStream: () => { throw new Error("mock stream should not be read"); } },
    forceUpload: true,
  });
  assert.equal(result.alreadyPresent, false);
  assert.deepEqual(methods, ["HEAD", "PUT"]);
});

test("multipart retry resumes completed parts and uploads only missing parts", async () => {
  const calls = [];
  const client = createInternetArchiveClient({
    env,
    transport: async (url, options) => {
      calls.push({ url, ...options });
      if (options.method === "HEAD") return { status: 404, headers: {}, body: "" };
      if (options.method === "GET") {
        return {
          status: 200,
          headers: {},
          body: `<ListPartsResult><Part><PartNumber>1</PartNumber><Size>67108864</Size><ETag>first</ETag></Part></ListPartsResult>`,
        };
      }
      if (options.method === "PUT") {
        return { status: 200, headers: { etag: '"second"' }, body: "" };
      }
      return { status: 200, headers: {}, body: "" };
    },
  });

  await client.upload({
    itemIdentifier: "gamepoint-video-large",
    filename: "large.mp4",
    mimeType: "video/mp4",
    title: "Large",
    description: "",
    size: 100 * 1024 * 1024 + 1,
    sourceFile: { createReadStream: () => { throw new Error("mock stream should not be read"); } },
    uploadId: "resume-id",
  });

  const partUploads = calls.filter(
    (call) => call.method === "PUT" && call.url.includes("partNumber=")
  );
  assert.equal(partUploads.length, 1);
  assert.match(partUploads[0].url, /partNumber=2/);
  assert.equal(partUploads[0].contentLength, 36 * 1024 * 1024 + 1);
  assert.equal(
    calls.some((call) => call.method === "POST" && call.url.includes("uploadId=")),
    true
  );
});

test("backup verification waits for exact size, checksum, public access, and range support", async () => {
  const fetched = [];
  const client = createInternetArchiveClient({
    env,
    fetchImpl: async (url, options = {}) => {
      fetched.push({ url, options });
      if (url.includes("/metadata/")) {
        return Response.json({
          files: [{ name: "film.mp4", size: "3", md5: "abc123" }],
        });
      }
      if (options.method === "HEAD") {
        return new Response(null, {
          status: 200,
          headers: { "content-type": "video/mp4", "content-length": "3" },
        });
      }
      return new Response(new Uint8Array([0, 1]), {
        status: 206,
        headers: {
          "content-range": "bytes 0-1/3",
          "content-type": "video/mp4",
        },
      });
    },
  });

  const result = await client.verify({
    itemIdentifier: "gamepoint-video-verify",
    filename: "film.mp4",
    mimeType: "video/mp4",
    expectedSize: 3,
    expectedChecksum: "abc123",
  });
  assert.equal(result.ready, true);
  assert.equal(result.status, "ready");
  assert.equal(result.size, 3);
  assert.equal(fetched.at(-1).options.headers.Range, "bytes=0-1");
});

test("backup verification rejects incorrect public length and byte-range totals", async (t) => {
  for (const testCase of [
    {
      name: "incorrect HEAD length",
      headLength: "4",
      contentRange: "bytes 0-1/3",
      reason: /size/,
    },
    {
      name: "incorrect Content-Range total",
      headLength: "3",
      contentRange: "bytes 0-1/4",
      reason: /byte-range/,
    },
    {
      name: "missing Content-Range",
      headLength: "3",
      contentRange: null,
      reason: /byte-range/,
    },
  ]) {
    await t.test(testCase.name, async () => {
      const client = createInternetArchiveClient({
        env,
        fetchImpl: async (url, options = {}) => {
          if (url.includes("/metadata/")) {
            return Response.json({
              files: [{ name: "film.mp4", size: "3", md5: "abc123" }],
            });
          }
          if (options.method === "HEAD") {
            return new Response(null, {
              status: 200,
              headers: {
                "content-type": "video/mp4",
                "content-length": testCase.headLength,
              },
            });
          }
          return new Response(new Uint8Array([0, 1]), {
            status: 206,
            headers: testCase.contentRange
              ? { "content-range": testCase.contentRange }
              : {},
          });
        },
      });
      const result = await client.verify({
        itemIdentifier: "gamepoint-video-range",
        filename: "film.mp4",
        mimeType: "video/mp4",
        expectedSize: 3,
        expectedChecksum: "abc123",
      });
      assert.equal(result.ready, false);
      assert.match(result.reason, testCase.reason);
    });
  }
});

test("backup verification stays processing until the indexed checksum matches", async () => {
  const client = createInternetArchiveClient({
    env,
    fetchImpl: async (url, options = {}) => {
      if (url.includes("/metadata/")) {
        return Response.json({
          files: [{ name: "film.mp4", size: "3", md5: "different" }],
        });
      }
      assert.fail(`Public file should not be probed before checksum matches: ${options.method}`);
    },
  });

  const result = await client.verify({
    itemIdentifier: "gamepoint-video-mismatch",
    filename: "film.mp4",
    mimeType: "video/mp4",
    expectedSize: 3,
    expectedChecksum: "expected",
  });
  assert.equal(result.status, "processing");
  assert.match(result.reason, /checksum/);
});
