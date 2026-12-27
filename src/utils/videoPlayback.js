export const ARCHIVE_PLAYBACK_PROVIDER = "internetarchive";
export const PLAYBACK_STARTUP_TIMEOUT_MS = 20_000;

const primaryProbeDecisions = new Map();
const PRIMARY_PROBE_CACHE_MS = 5 * 60 * 1000;

export function probePrimaryMedia(project, url, timeoutMs = 7000) {
  if (!url || typeof document === "undefined") {
    return Promise.resolve({ usable: false, reason: "unavailable" });
  }
  const cached = primaryProbeDecisions.get(url);
  const now = Date.now();
  if (cached?.promise) return cached.promise;
  if (cached?.decision && now - cached.at < PRIMARY_PROBE_CACHE_MS) {
    return Promise.resolve(cached.decision);
  }

  const promise = new Promise((resolve) => {
    const probe = document.createElement("video");
    let settled = false;
    const finish = (decision) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      probe.removeAttribute("src");
      probe.load();
      primaryProbeDecisions.set(url, { at: Date.now(), decision });
      resolve(decision);
    };
    const timer = window.setTimeout(
      () => finish({ usable: false, reason: "timeout" }),
      timeoutMs
    );
    probe.preload = "metadata";
    probe.muted = true;
    probe.playsInline = true;
    probe.onloadedmetadata = () => {
      const suspicious = isUnexpectedProviderMedia(project, probe);
      finish(
        suspicious
          ? { usable: false, reason: "provider_response_mismatch" }
          : { usable: true, reason: "metadata_match" }
      );
    };
    probe.onerror = () => finish({ usable: false, reason: "media_error" });
    probe.src = url;
  });
  primaryProbeDecisions.set(url, { at: now, promise });
  return promise;
}

export function getVerifiedArchivePlaybackUrl(project) {
  const backup = project?.archiveBackup;
  if (
    project?.playback?.fallbackEnabled !== true ||
    backup?.status !== "ready" ||
    !backup?.verificationTimestamp ||
    !backup?.itemIdentifier ||
    !backup?.originalFilename ||
    typeof backup.playbackUrl !== "string"
  ) {
    return "";
  }

  try {
    const url = new URL(backup.playbackUrl);
    const segments = url.pathname.split("/").filter(Boolean);
    const filename = decodeURIComponent(segments[segments.length - 1] || "");
    if (
      url.protocol !== "https:" ||
      url.hostname !== "archive.org" ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      segments.length !== 3 ||
      segments[0] !== "download" ||
      segments[1] !== backup.itemIdentifier ||
      filename !== backup.originalFilename
    ) {
      return "";
    }
    return url.toString();
  } catch {
    return "";
  }
}

export function isUnexpectedProviderMedia(project, media) {
  const expectedWidth = Number(project?.width);
  const expectedHeight = Number(project?.height);
  const parsedResolution = String(project?.resolution || "").match(
    /^(\d{2,5})\s*[x×X]\s*(\d{2,5})$/
  );
  const expectedRatio =
    Number(project?.aspectRatio) ||
    (expectedWidth > 0 && expectedHeight > 0
      ? expectedWidth / expectedHeight
      : parsedResolution
        ? Number(parsedResolution[1]) / Number(parsedResolution[2])
        : project?.orientation === "portrait"
          ? 9 / 16
          : project?.orientation === "square"
            ? 1
            : project?.orientation === "landscape"
              ? 16 / 9
              : 0);
  const actualWidth = Number(media?.videoWidth);
  const actualHeight = Number(media?.videoHeight);
  let dimensionsMismatch = false;
  if (expectedRatio > 0 && actualWidth > 0 && actualHeight > 0) {
    const actualRatio = actualWidth / actualHeight;
    const directDifference = Math.abs(actualRatio / expectedRatio - 1);
    const rotatedDifference = Math.abs(actualRatio * expectedRatio - 1);
    dimensionsMismatch = Math.min(directDifference, rotatedDifference) > 0.2;
  }

  const expectedDuration = Number(project?.duration);
  const actualDuration = Number(media?.duration);
  const durationMismatch =
    expectedDuration > 0 &&
    Number.isFinite(expectedDuration) &&
    actualDuration > 0 &&
    Number.isFinite(actualDuration) &&
    Math.abs(actualDuration - expectedDuration) >
      Math.max(3, expectedDuration * 0.35);
  return dimensionsMismatch && durationMismatch;
}

export function getPlaybackFailureTransition(
  provider,
  backupUrl,
  failedProviders
) {
  if (
    provider !== ARCHIVE_PLAYBACK_PROVIDER &&
    backupUrl &&
    !failedProviders.has(ARCHIVE_PLAYBACK_PROVIDER)
  ) {
    return { provider: ARCHIVE_PLAYBACK_PROVIDER, failed: false };
  }
  return { provider, failed: true };
}
