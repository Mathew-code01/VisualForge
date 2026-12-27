import test from "node:test";
import assert from "node:assert/strict";
import {
  clearThumbnailFailures,
  hasUnexpectedThumbnailDimensions,
  isThumbnailKnownFailed,
  recordThumbnailFailure,
  THUMBNAIL_FAILURE_TTL_MS,
} from "../src/utils/thumbnailFallback.js";

test("thumbnail failures are remembered briefly and recover after their TTL", () => {
  clearThumbnailFailures();
  recordThumbnailFailure("https://mathew.publit.io/file/poster.jpg", 1000);
  assert.equal(
    isThumbnailKnownFailed("https://mathew.publit.io/file/poster.jpg", 1001),
    true
  );
  assert.equal(
    isThumbnailKnownFailed(
      "https://mathew.publit.io/file/poster.jpg",
      1000 + THUMBNAIL_FAILURE_TTL_MS
    ),
    false
  );
});

test("detects decodable Publitio error images returned with unexpected dimensions", () => {
  const transformedUrl =
    "https://mathew.publit.io/file/w_300,h_200,c_fill/OptimAI.jpg";
  assert.equal(hasUnexpectedThumbnailDimensions(transformedUrl, 500, 500), true);
  assert.equal(hasUnexpectedThumbnailDimensions(transformedUrl, 300, 200), false);
  assert.equal(
    hasUnexpectedThumbnailDimensions("https://images.example/poster.jpg", 500, 500),
    false
  );
});

test("non-HTTP thumbnail data is not retained in the failure cache", () => {
  clearThumbnailFailures();
  recordThumbnailFailure("data:image/png;base64,small-image", 1000);
  assert.equal(
    isThumbnailKnownFailed("data:image/png;base64,small-image", 1001),
    false
  );
});
