import { useCallback, useEffect, useRef, useState } from "react";
import VimeoPlayer from "@vimeo/player";
import { apiUrl } from "../config/api.js";
import {
  buildVimeoEmbedUrl,
  getMediaPlatform,
  resolveVimeoId,
} from "../utils/media.js";
import {
  PROVIDER_FAILURE_CACHE_TTL_MS,
  clearProviderFailure,
  hasRecentProviderFailure,
  recordProviderFailure,
  subscribeVideoMetadataCache,
} from "../firebase/videoMetadataCache.js";
import {
  ARCHIVE_PLAYBACK_PROVIDER,
  getPlaybackFailureTransition,
  getVerifiedArchivePlaybackUrl,
  isUnexpectedProviderMedia,
  PLAYBACK_STARTUP_TIMEOUT_MS,
} from "../utils/videoPlayback.js";

const reportedEvents = new Set();
const failedProvidersByVideo = new Map();

function browserStorage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function playbackSessionState(videoId, primaryProvider, backupUrl) {
  const now = Date.now();
  const expiryByProvider = failedProvidersByVideo.get(videoId) || new Map();
  for (const [provider, expiresAt] of expiryByProvider) {
    if (expiresAt <= now) expiryByProvider.delete(provider);
  }
  const storage = browserStorage();
  if (storage) {
    for (const provider of [primaryProvider, ARCHIVE_PLAYBACK_PROVIDER]) {
      if (hasRecentProviderFailure(storage, videoId, provider, now)) {
        expiryByProvider.set(provider, now + PROVIDER_FAILURE_CACHE_TTL_MS);
      }
    }
  }
  failedProvidersByVideo.set(videoId, expiryByProvider);
  const failed = new Set(expiryByProvider.keys());
  const canStartBackup =
    failed.has(primaryProvider) &&
    Boolean(backupUrl) &&
    !failed.has(ARCHIVE_PLAYBACK_PROVIDER);
  return {
    provider: canStartBackup ? ARCHIVE_PLAYBACK_PROVIDER : primaryProvider,
    failed: failed.has(primaryProvider) && !canStartBackup,
    failures: new Set(failed),
  };
}

function playbackReason(error, mediaError) {
  const code = Number(mediaError?.code || error?.code);
  if (code === 3) return "decode_error";
  if (code === 4) return "unsupported_format";
  if (code === 2) return "network";
  return "provider_error";
}

function reportPlayback(videoId, event, provider, reason) {
  const key = `${videoId}:${event}:${provider}:${reason || ""}`;
  if (!videoId || reportedEvents.has(key)) return;
  reportedEvents.add(key);
  void fetch(apiUrl(`/api/public/videos/${encodeURIComponent(videoId)}/playback`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, provider, ...(reason ? { reason } : {}) }),
  }).then((response) => {
    if (!response.ok) {
      console.warn(`[video] Playback report was rejected (${response.status}).`);
    }
  }).catch((error) => {
    console.warn("[video] Playback report failed:", error?.message || error);
  });
}

export default function ResilientVideo({
  project,
  className = "",
  controls = false,
  autoplay = false,
  muted = true,
  loop = false,
  playsInline = true,
  preload = "metadata",
  ambient = false,
  title,
  onReady,
  onError,
  onTimeUpdate,
  resetOnPause = false,
}) {
  const [liveProject, setLiveProject] = useState(project);

  useEffect(() => {
    setLiveProject(project);
  }, [project]);

  useEffect(() => {
    if (!project?.id) return undefined;
    return subscribeVideoMetadataCache((videos) => {
      const updated = videos.find((video) => video.id === project.id);
      if (updated) setLiveProject(updated);
    });
  }, [project?.id]);

  const currentProject =
    liveProject?.id === project?.id ? liveProject : project;
  const platform = getMediaPlatform(currentProject);
  const vimeoId = resolveVimeoId(currentProject);
  const primaryProvider = platform === "vimeo" ? "vimeo" : "publitio";
  const backupUrl = getVerifiedArchivePlaybackUrl(currentProject);
  const initialSession = playbackSessionState(
    currentProject?.id,
    primaryProvider,
    backupUrl
  );
  const [activeProvider, setActiveProvider] = useState(initialSession.provider);
  const [failed, setFailed] = useState(initialSession.failed);
  const [renderVersion, setRenderVersion] = useState(0);
  const [fallbackAutoplay, setFallbackAutoplay] = useState(false);
  const failedProviders = useRef(initialSession.failures);
  const mediaRef = useRef(null);
  const iframeRef = useRef(null);
  const startupTimer = useRef(null);
  const currentProvider = useRef(activeProvider);
  const playRequested = useRef(false);
  const previousBackupUrl = useRef(backupUrl);
  const backupUrlRef = useRef(backupUrl);
  const onErrorRef = useRef(onError);
  const onReadyRef = useRef(onReady);
  backupUrlRef.current = backupUrl;
  onErrorRef.current = onError;
  onReadyRef.current = onReady;

  useEffect(() => {
    currentProvider.current = activeProvider;
  }, [activeProvider]);

  useEffect(() => {
    const session = playbackSessionState(
      currentProject?.id,
      primaryProvider,
      backupUrlRef.current
    );
    failedProviders.current = session.failures;
    playRequested.current = false;
    setFallbackAutoplay(false);
    setActiveProvider(session.provider);
    setFailed(session.failed);
    setRenderVersion((version) => version + 1);
    if (session.failed) onErrorRef.current?.("provider_error");
  }, [
    currentProject?.id,
    currentProject?.resourceId,
    currentProject?.url,
    primaryProvider,
  ]);

  useEffect(() => {
    if (previousBackupUrl.current === backupUrl) return;
    previousBackupUrl.current = backupUrl;
    if (!currentProject?.id) return;

    const storage = browserStorage();
    if (storage) {
      clearProviderFailure(
        storage,
        currentProject.id,
        ARCHIVE_PLAYBACK_PROVIDER
      );
    }
    failedProvidersByVideo.get(currentProject.id)?.delete(
      ARCHIVE_PLAYBACK_PROVIDER
    );
    failedProviders.current.delete(ARCHIVE_PLAYBACK_PROVIDER);

    if (failedProviders.current.has(primaryProvider) || failed) {
      const session = playbackSessionState(
        currentProject.id,
        primaryProvider,
        backupUrl
      );
      failedProviders.current = session.failures;
      setActiveProvider(session.provider);
      setFailed(session.failed);
      setRenderVersion((version) => version + 1);
    }
  }, [
    backupUrl,
    currentProject?.id,
    failed,
    primaryProvider,
  ]);

  const clearStartupTimer = useCallback(() => {
    if (startupTimer.current) window.clearTimeout(startupTimer.current);
    startupTimer.current = null;
  }, []);

  const failProvider = useCallback((reason) => {
    const provider = currentProvider.current;
    if (failedProviders.current.has(provider)) return;
    failedProviders.current.add(provider);
    if (currentProject?.id) {
      const session = failedProvidersByVideo.get(currentProject.id) || new Map();
      session.set(provider, Date.now() + PROVIDER_FAILURE_CACHE_TTL_MS);
      failedProvidersByVideo.set(currentProject.id, session);
      const storage = browserStorage();
      if (storage) recordProviderFailure(storage, currentProject.id, provider);
    }
    clearStartupTimer();
    reportPlayback(currentProject?.id, "failure", provider, reason);
    const transition = getPlaybackFailureTransition(
      provider,
      backupUrl,
      failedProviders.current
    );
    if (!transition.failed) {
      setFallbackAutoplay(playRequested.current || autoplay);
      currentProvider.current = transition.provider;
      setActiveProvider(transition.provider);
      setRenderVersion((version) => version + 1);
      return;
    }
    setFailed(true);
    onErrorRef.current?.(reason);
  }, [
    autoplay,
    backupUrl,
    clearStartupTimer,
    currentProject?.id,
  ]);

  const startStartupTimer = useCallback(() => {
    playRequested.current = true;
    clearStartupTimer();
    startupTimer.current = window.setTimeout(() => {
      failProvider("startup_timeout");
    }, PLAYBACK_STARTUP_TIMEOUT_MS);
  }, [clearStartupTimer, failProvider]);

  useEffect(() => {
    if (
      activeProvider === primaryProvider &&
      !currentProject?.url &&
      !vimeoId &&
      backupUrl
    ) {
      failProvider("network");
    }
  }, [
    activeProvider,
    backupUrl,
    currentProject?.url,
    failProvider,
    primaryProvider,
    vimeoId,
  ]);

  useEffect(() => () => clearStartupTimer(), [clearStartupTimer]);

  useEffect(() => {
    if (
      activeProvider !== ARCHIVE_PLAYBACK_PROVIDER ||
      (!playRequested.current && !autoplay)
    ) {
      return;
    }
    startStartupTimer();
    const playPromise = mediaRef.current?.play();
    if (playPromise) {
      playPromise.catch((error) => {
        if (error?.name !== "NotAllowedError") {
          failProvider(playbackReason(error));
        } else {
          clearStartupTimer();
        }
      });
    }
  }, [
    activeProvider,
    autoplay,
    clearStartupTimer,
    failProvider,
    startStartupTimer,
  ]);

  useEffect(() => {
    if (!controls && !autoplay && !fallbackAutoplay) mediaRef.current?.pause();
  }, [activeProvider, autoplay, controls, fallbackAutoplay]);

  useEffect(() => {
    if (activeProvider !== "vimeo" || !vimeoId || !iframeRef.current) return undefined;
    const player = new VimeoPlayer(iframeRef.current);
    let disposed = false;
    const playStarted = () => startStartupTimer();
    const paused = () => {
      playRequested.current = false;
      clearStartupTimer();
    };
    const playing = () => {
      clearStartupTimer();
      const storage = browserStorage();
      if (currentProject?.id && storage) {
        clearProviderFailure(storage, currentProject.id, "vimeo");
        failedProvidersByVideo.get(currentProject.id)?.delete("vimeo");
      }
      onReadyRef.current?.();
    };
    const error = (event) => {
      if (event?.name !== "NotAllowedError") {
        failProvider(playbackReason(event));
      }
    };

    player.on("play", playStarted);
    player.on("playing", playing);
    player.on("pause", paused);
    player.on("error", error);
    if (autoplay) startStartupTimer();
    player.ready().then(() => {
      if (disposed) return;
      onReadyRef.current?.();
      if (autoplay) {
        playRequested.current = true;
        return player.play().catch((playError) => {
          if (playError?.name !== "NotAllowedError") {
            failProvider(playbackReason(playError));
          } else {
            clearStartupTimer();
          }
        });
      }
      return undefined;
    }).catch((readyError) => {
      if (!disposed) failProvider(playbackReason(readyError));
    });

    return () => {
      disposed = true;
      clearStartupTimer();
      player.off("play", playStarted);
      player.off("playing", playing);
      player.off("pause", paused);
      player.off("error", error);
      void player.destroy().catch(() => {});
    };
  }, [
    activeProvider,
    autoplay,
    clearStartupTimer,
    currentProject?.id,
    failProvider,
    startStartupTimer,
    vimeoId,
  ]);

  const src =
    activeProvider === ARCHIVE_PLAYBACK_PROVIDER
      ? backupUrl
      : currentProject?.url || "";

  const handleLoadedMetadata = (event) => {
    if (isUnexpectedProviderMedia(currentProject, event.currentTarget)) {
      failProvider("provider_error");
      return;
    }
    onReadyRef.current?.();
  };

  if (failed || (!src && !(activeProvider === "vimeo" && vimeoId))) return null;

  if (activeProvider === "vimeo" && vimeoId) {
    return (
      <iframe
        key={`${vimeoId}:${renderVersion}`}
        ref={iframeRef}
        className={className}
        src={buildVimeoEmbedUrl(vimeoId, { ambient, autoplay })}
        title={title || currentProject?.title || "Video"}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen={controls}
        onError={() => failProvider("network")}
      />
    );
  }

  return (
    <video
      key={`${activeProvider}:${src}:${renderVersion}`}
      ref={mediaRef}
      className={className}
      src={src}
      poster={currentProject?.thumbnail || undefined}
      controls={controls}
      autoPlay={autoplay || fallbackAutoplay}
      muted={muted}
      loop={loop}
      playsInline={playsInline}
      preload={preload}
      onLoadedMetadata={handleLoadedMetadata}
      onLoadedData={() => onReadyRef.current?.()}
      onPlay={startStartupTimer}
      onPlaying={() => {
        clearStartupTimer();
        const storage = browserStorage();
        if (currentProject?.id && storage) {
          clearProviderFailure(storage, currentProject.id, activeProvider);
          failedProvidersByVideo.get(currentProject.id)?.delete(activeProvider);
        }
        onReadyRef.current?.();
        if (activeProvider === ARCHIVE_PLAYBACK_PROVIDER) {
          reportPlayback(
            currentProject?.id,
            "success",
            ARCHIVE_PLAYBACK_PROVIDER
          );
        }
      }}
      onPause={() => {
        playRequested.current = false;
        clearStartupTimer();
        if (resetOnPause && mediaRef.current) mediaRef.current.currentTime = 0;
      }}
      onTimeUpdate={onTimeUpdate}
      onError={(event) =>
        failProvider(playbackReason(null, event.currentTarget.error))
      }
    />
  );
}
