import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import { tusUpload } from "../src/utils/tusUpload.js";

/** Minimal tus 1.0.0 server. `plan(n, req)` may return an action for the nth PATCH. */
function makeServer(plan = () => null) {
  let received = Buffer.alloc(0);
  let patchCount = 0;
  const server = http.createServer((req, res) => {
    res.setHeader("Tus-Resumable", "1.0.0");
    if (req.method === "HEAD") {
      res.setHeader("Upload-Offset", String(received.length));
      res.writeHead(200).end();
      return;
    }
    if (req.method === "PATCH") {
      patchCount += 1;
      const action = plan(patchCount, req);
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const body = Buffer.concat(chunks);
        const claimed = Number(req.headers["upload-offset"]);
        if (action === "forbidden") return res.writeHead(403).end();
        if (action === "fail") return res.writeHead(500).end();
        if (action === "partial-then-fail") {
          // Server persisted half of this chunk, then the connection "dropped".
          if (claimed === received.length) received = Buffer.concat([received, body.subarray(0, Math.floor(body.length / 2))]);
          return res.writeHead(500).end();
        }
        if (claimed !== received.length) return res.writeHead(409).end();
        received = Buffer.concat([received, body]);
        res.setHeader("Upload-Offset", String(received.length));
        res.writeHead(204).end();
      });
    }
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () =>
      resolve({
        url: `http://127.0.0.1:${server.address().port}/upload`,
        get received() { return received; },
        get patches() { return patchCount; },
        close: () => new Promise((r) => server.close(r)),
      })
    )
  );
}

const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const makeFile = (bytes) => {
  const buf = crypto.randomBytes(bytes);
  return { buf, blob: new Blob([buf]) };
};

test("uploads in chunks, reports monotonic progress ending at 100, bytes identical", async () => {
  const srv = await makeServer();
  const { buf, blob } = makeFile(5 * 1024 * 1024 + 123);
  const progress = [];
  await tusUpload({ uploadUrl: srv.url, file: blob, chunkSize: 1024 * 1024, onProgress: (p) => progress.push(p) });
  assert.equal(sha(srv.received), sha(buf));
  assert.equal(srv.patches, 6);
  assert.equal(progress.at(-1), 100);
  assert.deepEqual([...progress].sort((a, b) => a - b), progress);
  await srv.close();
});

test("resumes after a failed chunk instead of starting over", async () => {
  const srv = await makeServer((n) => (n === 3 ? "fail" : null));
  const { buf, blob } = makeFile(4 * 1024 * 1024);
  await tusUpload({ uploadUrl: srv.url, file: blob, chunkSize: 1024 * 1024, retryDelayMs: 1 });
  assert.equal(sha(srv.received), sha(buf));
  assert.equal(srv.patches, 5); // 4 chunks + exactly one retry, not a restart
  await srv.close();
});

test("resumes from the server's real offset after a PARTIALLY written chunk", async () => {
  const srv = await makeServer((n) => (n === 2 ? "partial-then-fail" : null));
  const { buf, blob } = makeFile(3 * 1024 * 1024);
  await tusUpload({ uploadUrl: srv.url, file: blob, chunkSize: 1024 * 1024, retryDelayMs: 1 });
  assert.equal(sha(srv.received), sha(buf), "file must be byte-identical with no duplicated or missing bytes");
  await srv.close();
});

test("a non-retryable 403 fails immediately", async () => {
  const srv = await makeServer(() => "forbidden");
  const { blob } = makeFile(2 * 1024 * 1024);
  await assert.rejects(
    tusUpload({ uploadUrl: srv.url, file: blob, chunkSize: 1024 * 1024, retryDelayMs: 1 }),
    /403/
  );
  assert.equal(srv.patches, 1);
  await srv.close();
});

test("gives up with a clear error after the retry budget is spent", async () => {
  const srv = await makeServer(() => "fail");
  const { blob } = makeFile(1024 * 1024);
  await assert.rejects(
    tusUpload({ uploadUrl: srv.url, file: blob, chunkSize: 512 * 1024, maxRetries: 2, retryDelayMs: 1 }),
    /after 2 retries/
  );
  await srv.close();
});
