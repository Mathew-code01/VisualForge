import test from "node:test";
import assert from "node:assert/strict";
import {
  isPermanentGoogleError,
  isTransientGoogleError,
  structuredError,
} from "../server/utils/serviceError.js";

test("classifies transient and permanent Google errors", () => {
  assert.equal(isTransientGoogleError({ code: 8 }), true);
  assert.equal(isTransientGoogleError({ code: 14 }), true);
  assert.equal(isPermanentGoogleError({ code: 7 }), true);
  assert.equal(isPermanentGoogleError({ code: 16 }), true);
});

test("structured errors preserve operation context without credentials", () => {
  const result = structuredError(
    { code: 8, statusCode: 429, message: "Quota exceeded" },
    { operation: "get.videos", requestId: "test-1" }
  );
  assert.equal(result.code, 8);
  assert.equal(result.statusCode, 429);
  assert.deepEqual(result.context, {
    operation: "get.videos",
    requestId: "test-1",
  });
});
