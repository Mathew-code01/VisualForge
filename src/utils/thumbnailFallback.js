export const THUMBNAIL_FAILURE_TTL_MS = 5 * 60 * 1000;

const failedThumbnails = new Map();

export function isThumbnailKnownFailed(source, now = Date.now()) {
  if (!source) return false;
  const failedAt = failedThumbnails.get(source);
  if (!Number.isFinite(failedAt)) return false;
  if (failedAt > now || now - failedAt >= THUMBNAIL_FAILURE_TTL_MS) {
    failedThumbnails.delete(source);
    return false;
  }
  return true;
}

export function recordThumbnailFailure(source, now = Date.now()) {
  if (!source) return;
  try {
    const url = new URL(source);
    if (url.protocol === "https:" || url.protocol === "http:") {
      failedThumbnails.set(source, now);
    }
  } catch {
    return;
  }
}

export function hasUnexpectedThumbnailDimensions(source, width, height) {
  try {
    const url = new URL(source);
    const expected = url.pathname.match(/\/w_(\d+),h_(\d+)(?:,|\/)/i);
    if (
      !url.hostname.endsWith(".publit.io") ||
      !expected ||
      Number(width) <= 0 ||
      Number(height) <= 0
    ) {
      return false;
    }
    return Number(width) !== Number(expected[1]) || Number(height) !== Number(expected[2]);
  } catch {
    return false;
  }
}

export function clearThumbnailFailures() {
  failedThumbnails.clear();
}
