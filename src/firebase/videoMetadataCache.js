export const VIDEO_METADATA_CACHE_KEY = "visualforge:videos:v1";
export const VIDEO_METADATA_CACHE_TTL_MS = 5 * 60 * 1000;
export const PROVIDER_FAILURE_CACHE_KEY = "visualforge:provider-failures:v1";
export const PROVIDER_FAILURE_CACHE_TTL_MS = 90 * 1000;

const metadataSubscribers = new Set();

function notifyMetadataSubscribers(videos) {
  for (const subscriber of metadataSubscribers) {
    try {
      subscriber(videos);
    } catch (error) {
      console.warn("[videos] Metadata subscriber failed:", error?.message || error);
    }
  }
}

export function publishVideoMetadataCache(videos) {
  notifyMetadataSubscribers(videos);
}

export function subscribeVideoMetadataCache(subscriber) {
  metadataSubscribers.add(subscriber);
  return () => metadataSubscribers.delete(subscriber);
}

export function readVideoMetadataCache(storage, now = Date.now()) {
  try {
    const raw = storage.getItem(VIDEO_METADATA_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (
      cached?.version !== 1 ||
      !Array.isArray(cached.videos) ||
      !Number.isFinite(cached.savedAt)
    ) {
      return null;
    }
    return {
      videos: cached.videos,
      fresh:
        cached.savedAt <= now &&
        now - cached.savedAt < VIDEO_METADATA_CACHE_TTL_MS,
    };
  } catch (error) {
    console.warn("[videos] Could not read metadata cache:", error?.message || error);
    return null;
  }
}

export function writeVideoMetadataCache(storage, videos, now = Date.now()) {
  try {
    storage.setItem(
      VIDEO_METADATA_CACHE_KEY,
      JSON.stringify({ version: 1, savedAt: now, videos })
    );
  } catch (error) {
    console.warn("[videos] Could not save metadata cache:", error?.message || error);
  } finally {
    publishVideoMetadataCache(videos);
  }
}

export function clearVideoMetadataCache(storage) {
  try {
    storage.removeItem(VIDEO_METADATA_CACHE_KEY);
  } catch (error) {
    console.warn("[videos] Could not clear metadata cache:", error?.message || error);
  }
}

export function updateVideoMetadataCacheEntry(storage, videoId, updates, now = Date.now()) {
  try {
    const stored = JSON.parse(storage.getItem(VIDEO_METADATA_CACHE_KEY) || "null");
    const cached = readVideoMetadataCache(storage, now);
    if (!cached) return;
    const videos = cached.videos.map((video) =>
      video.id === videoId ? { ...video, ...updates } : video
    );
    storage.setItem(
      VIDEO_METADATA_CACHE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: Number.isFinite(stored?.savedAt) ? stored.savedAt : now,
        videos,
      })
    );
    notifyMetadataSubscribers(videos);
  } catch (error) {
    console.warn("[videos] Could not update metadata cache entry:", error?.message || error);
  }
}

export function removeVideoMetadataCacheEntry(storage, videoId) {
  try {
    const stored = JSON.parse(storage.getItem(VIDEO_METADATA_CACHE_KEY) || "null");
    if (stored?.version !== 1 || !Array.isArray(stored.videos)) return;
    storage.setItem(
      VIDEO_METADATA_CACHE_KEY,
      JSON.stringify({
        ...stored,
        videos: stored.videos.filter((video) => video.id !== videoId),
      })
    );
    notifyMetadataSubscribers(
      stored.videos.filter((video) => video.id !== videoId)
    );
  } catch (error) {
    console.warn("[videos] Could not invalidate metadata cache entry:", error?.message || error);
  }
}

function readProviderFailures(storage, now) {
  try {
    const raw = storage.getItem(PROVIDER_FAILURE_CACHE_KEY);
    if (!raw) return {};
    const cached = JSON.parse(raw);
    if (cached?.version !== 1 || typeof cached.failures !== "object") return {};
    return Object.fromEntries(
      Object.entries(cached.failures).filter(([, failedAt]) =>
        Number.isFinite(failedAt) &&
        failedAt <= now &&
        now - failedAt < PROVIDER_FAILURE_CACHE_TTL_MS
      )
    );
  } catch (error) {
    console.warn("[video] Could not read provider failure cache:", error?.message || error);
    return {};
  }
}

export function hasRecentProviderFailure(storage, videoId, provider, now = Date.now()) {
  if (!videoId || !provider) return false;
  const failures = readProviderFailures(storage, now);
  return Boolean(failures[`${videoId}:${provider}`]);
}

export function recordProviderFailure(storage, videoId, provider, now = Date.now()) {
  if (!videoId || !provider) return;
  try {
    const failures = readProviderFailures(storage, now);
    failures[`${videoId}:${provider}`] = now;
    storage.setItem(
      PROVIDER_FAILURE_CACHE_KEY,
      JSON.stringify({ version: 1, failures })
    );
  } catch (error) {
    console.warn("[video] Could not save provider failure cache:", error?.message || error);
  }
}

export function clearProviderFailure(storage, videoId, provider) {
  if (!videoId || !provider) return;
  try {
    const failures = readProviderFailures(storage, Date.now());
    delete failures[`${videoId}:${provider}`];
    storage.setItem(
      PROVIDER_FAILURE_CACHE_KEY,
      JSON.stringify({ version: 1, failures })
    );
  } catch (error) {
    console.warn("[video] Could not clear provider failure cache:", error?.message || error);
  }
}
