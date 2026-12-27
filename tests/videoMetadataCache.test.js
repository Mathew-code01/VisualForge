import test from "node:test";
import assert from "node:assert/strict";
import {
  clearProviderFailure,
  clearVideoMetadataCache,
  hasRecentProviderFailure,
  recordProviderFailure,
  readVideoMetadataCache,
  subscribeVideoMetadataCache,
  PROVIDER_FAILURE_CACHE_TTL_MS,
  VIDEO_METADATA_CACHE_KEY,
  VIDEO_METADATA_CACHE_TTL_MS,
  updateVideoMetadataCacheEntry,
  writeVideoMetadataCache,
} from "../src/firebase/videoMetadataCache.js";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("video metadata cache is versioned, TTL-aware, and invalidatable", () => {
  const storage = createMemoryStorage();
  const videos = [{ id: "video-1", title: "Cached metadata" }];
  writeVideoMetadataCache(storage, videos, 1000);

  assert.deepEqual(readVideoMetadataCache(storage, 1001), {
    videos,
    fresh: true,
  });
  assert.equal(
    readVideoMetadataCache(storage, 1000 + VIDEO_METADATA_CACHE_TTL_MS).fresh,
    false
  );

  clearVideoMetadataCache(storage);
  assert.equal(storage.getItem(VIDEO_METADATA_CACHE_KEY), null);
});

test("video metadata cache ignores unsupported versions and malformed JSON", () => {
  const storage = createMemoryStorage();
  storage.setItem(VIDEO_METADATA_CACHE_KEY, JSON.stringify({ version: 2, videos: [] }));
  assert.equal(readVideoMetadataCache(storage), null);

  storage.setItem(VIDEO_METADATA_CACHE_KEY, "{bad json");
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    assert.equal(readVideoMetadataCache(storage), null);
  } finally {
    console.warn = originalWarn;
  }
});

test("a single video metadata update preserves other cached records and the original TTL", () => {
  const storage = createMemoryStorage();
  const videos = [
    { id: "video-1", title: "Before", thumbnail: "old.jpg" },
    { id: "video-2", title: "Unchanged" },
  ];
  writeVideoMetadataCache(storage, videos, 1000);

  updateVideoMetadataCacheEntry(storage, "video-1", {
    title: "After",
    thumbnail: "new.jpg",
  }, 2000);

  const cache = JSON.parse(storage.getItem(VIDEO_METADATA_CACHE_KEY));
  assert.equal(cache.savedAt, 1000);
  assert.deepEqual(cache.videos, [
    { id: "video-1", title: "After", thumbnail: "new.jpg" },
    { id: "video-2", title: "Unchanged" },
  ]);
});

test("metadata updates notify mounted players without adding Firestore listeners", () => {
  const storage = createMemoryStorage();
  const published = [];
  const unsubscribe = subscribeVideoMetadataCache((videos) => published.push(videos));
  try {
    writeVideoMetadataCache(storage, [{ id: "video-1", archiveBackup: { status: "uploading" } }], 1000);
    updateVideoMetadataCacheEntry(
      storage,
      "video-1",
      { archiveBackup: { status: "ready", playbackUrl: "https://archive.org/video.mp4" } },
      2000
    );

    assert.equal(published.length, 2);
    assert.equal(published[1][0].archiveBackup.status, "ready");
    assert.equal(
      published[1][0].archiveBackup.playbackUrl,
      "https://archive.org/video.mp4"
    );
  } finally {
    unsubscribe();
  }
});

test("confirmed provider failures expire quickly and can be invalidated on recovery", () => {
  const storage = createMemoryStorage();
  const now = Date.now();
  recordProviderFailure(storage, "video-1", "publitio", now);
  assert.equal(hasRecentProviderFailure(storage, "video-1", "publitio", now + 1), true);
  assert.equal(
    hasRecentProviderFailure(
      storage,
      "video-1",
      "publitio",
      now + PROVIDER_FAILURE_CACHE_TTL_MS
    ),
    false
  );

  recordProviderFailure(storage, "video-1", "publitio", now);
  recordProviderFailure(storage, "video-2", "vimeo", now);
  clearProviderFailure(storage, "video-1", "publitio");
  assert.equal(hasRecentProviderFailure(storage, "video-1", "publitio", now + 1), false);
  assert.equal(hasRecentProviderFailure(storage, "video-2", "vimeo", now + 1), true);
});
