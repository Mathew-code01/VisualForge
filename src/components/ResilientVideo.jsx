import { useCallback, useEffect, useRef, useState } from "react";
import VimeoPlayer from "@vimeo/player";
import { apiUrl } from "../config/api.js";
import {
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
  probePrimaryMedia,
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
  title,
  onReady,
  onError,
  onAutoplayBlocked,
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
  const src =
    activeProvider === ARCHIVE_PLAYBACK_PROVIDER
      ? backupUrl
      : currentProject?.url || "";
  const [failed, setFailed] = useState(initialSession.failed);
  const [renderVersion, setRenderVersion] = useState(0);
  const [fallbackAutoplay, setFallbackAutoplay] = useState(false);
  const [primaryProbePending, setPrimaryProbePending] = useState(
    () => Boolean(backupUrl && primaryProvider !== "vimeo")
  );
  const [mediaReady, setMediaReady] = useState(false);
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
  const onAutoplayBlockedRef = useRef(onAutoplayBlocked);
  backupUrlRef.current = backupUrl;
  onErrorRef.current = onError;
  onReadyRef.current = onReady;
  onAutoplayBlockedRef.current = onAutoplayBlocked;

  useEffect(() => {
    if (
      !backupUrl ||
      primaryProvider === "vimeo" ||
      activeProvider !== primaryProvider ||
      !currentProject?.url
    ) {
      setPrimaryProbePending(false);
      return undefined;
    }
    setPrimaryProbePending(true);
    let disposed = false;
    probePrimaryMedia(currentProject, currentProject.url).then((decision) => {
      if (disposed) return;
      if (!decision.usable) {
        setFallbackAutoplay(playRequested.current || autoplay);
        currentProvider.current = ARCHIVE_PLAYBACK_PROVIDER;
        failedProviders.current.add(primaryProvider);
        setActiveProvider(ARCHIVE_PLAYBACK_PROVIDER);
        setRenderVersion((version) => version + 1);
      }
      setPrimaryProbePending(false);
    });
    return () => {
      disposed = true;
    };
  }, [activeProvider, autoplay, backupUrl, currentProject, primaryProvider]);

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

  const retryCurrentVideo = useCallback(() => {
    if (currentProject?.id) {
      failedProvidersByVideo.delete(currentProject.id);
      const storage = browserStorage();
      if (storage) {
        clearProviderFailure(storage, currentProject.id, primaryProvider);
        clearProviderFailure(storage, currentProject.id, ARCHIVE_PLAYBACK_PROVIDER);
      }
    }
    failedProviders.current = new Set();
    playRequested.current = false;
    setFallbackAutoplay(false);
    setFailed(false);
    setActiveProvider(primaryProvider);
    setPrimaryProbePending(Boolean(
      backupUrl &&
      primaryProvider !== "vimeo"
    ));
    setRenderVersion((version) => version + 1);
  }, [backupUrl, currentProject?.id, primaryProvider]);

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
    if (activeProvider === "vimeo" || primaryProbePending) return;
    const node = mediaRef.current;
    if (!node) return;
    if (autoplay || fallbackAutoplay) {
      if (node.paused) {
        startStartupTimer();
        const playPromise = node.play();
        if (playPromise) {
          playPromise.catch((error) => {
            if (error?.name === "NotAllowedError") {
              clearStartupTimer();
              onAutoplayBlockedRef.current?.();
            } else {
              // AbortError / transient load interruption — let native onError handle real source failures.
              clearStartupTimer();
            }
          });
        }
      }
      return;
    }
    if (!controls && !node.paused) {
      node.pause();
    }
  }, [
    activeProvider,
    autoplay,
    clearStartupTimer,
    controls,
    fallbackAutoplay,
    primaryProbePending,
    src,
    startStartupTimer,
  ]);

  useEffect(() => {
    if (activeProvider !== "vimeo" || !vimeoId || !iframeRef.current) return undefined;
    const numericId = Number(vimeoId);
    const player = new VimeoPlayer(iframeRef.current, {
      id: Number.isFinite(numericId) ? numericId : undefined,
      url: Number.isFinite(numericId) ? undefined : currentProject?.url,
      autoplay,
      muted,
      loop,
      controls,
      responsive: true,
      dnt: true,
    });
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
            onAutoplayBlockedRef.current?.();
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
    controls,
    currentProject?.id,
    currentProject?.url,
    failProvider,
    loop,
    muted,
    startStartupTimer,
    vimeoId,
  ]);

  useEffect(() => {
    setMediaReady(false);
  }, [activeProvider, src]);

  const handleLoadedMetadata = (event) => {
    if (isUnexpectedProviderMedia(currentProject, event.currentTarget)) {
      failProvider("provider_error");
      return;
    }
    onReadyRef.current?.();
  };

  if (failed) {
    return (
      <div className={`${className} resilient-video__error`} role="status">
        <span>Preview unavailable</span>
        <button type="button" onClick={retryCurrentVideo}>
          Try again
        </button>
      </div>
    );
  }

  if (
    primaryProbePending ||
    (!src && !(activeProvider === "vimeo" && vimeoId))
  ) {
    return null;
  }

  if (activeProvider === "vimeo" && vimeoId) {
    return (
      <div
        key={`${vimeoId}:${renderVersion}`}
        ref={iframeRef}
        className={className}
        role="group"
        aria-label={title || currentProject?.title || "Video"}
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
      style={{ opacity: mediaReady ? 1 : 0 }}
      controls={controls}
      autoPlay={autoplay || fallbackAutoplay}
      muted={muted}
      loop={loop}
      playsInline={playsInline}
      preload={preload}
      onLoadedMetadata={(event) => {
        handleLoadedMetadata(event);
        setMediaReady(true);
      }}
      onLoadedData={() => {
        setMediaReady(true);
        onReadyRef.current?.();
      }}
      onCanPlay={() => setMediaReady(true)}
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
