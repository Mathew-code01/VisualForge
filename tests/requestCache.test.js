import test from "node:test";
import assert from "node:assert/strict";
import { createRequestCache } from "../server/utils/requestCache.js";

test("request cache expires successful values", async () => {
  const cache = createRequestCache({ ttlMs: 10 });
  cache.set("content", { ok: true }, 100);
  assert.deepEqual(cache.get("content"), { ok: true });
  await new Promise((resolve) => setTimeout(resolve, 140));
  assert.equal(cache.get("content"), undefined);
});

test("request cache deduplicates concurrent identical operations", async () => {
  const cache = createRequestCache();
  let calls = 0;
  const operation = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return "done";
  };
  const [a, b] = await Promise.all([
    cache.dedupe("same", operation),
    cache.dedupe("same", operation),
  ]);
  assert.equal(a, "done");
  assert.equal(b, "done");
  assert.equal(calls, 1);
});
