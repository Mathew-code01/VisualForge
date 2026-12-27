import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Play } from "lucide-react";
import ResilientVideo from "./ResilientVideo.jsx";
import SafeThumbnail from "./SafeThumbnail.jsx";
import { createViewportPlaybackCoordinator } from "../utils/viewportPlayback.js";
import "../styles/components/smart-video.css";

const pagePlaybackCoordinator =
  typeof window !== "undefined" ? createViewportPlaybackCoordinator() : null;

export default function SmartVideo({
  project,
  className = "",
  posterOnly = false,
  priority = 0,
  threshold = 0.2,
  showPlayAffordance = true,
  hideErrorBadge = false,
  eager = false,
}) {
  const containerRef = useRef(null);

  const [isVisible, setIsVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [canRender, setCanRender] = useState(eager);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [manualPlay, setManualPlay] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const saveData =
    typeof navigator !== "undefined" && Boolean(navigator.connection?.saveData);
  const displaySettings = project?.displaySettings || {};
  const allowAutoplay =
    displaySettings.autoplay !== false && !prefersReducedMotion && !saveData;
  const isMuted = displaySettings.muted !== false;
  const isLoop = displaySettings.loop !== false;

  const handleReady = useCallback(() => {
    setLoaded(true);
    setHasError(false);
  }, []);

  const handlePlaybackError = useCallback(() => {
    setLoaded(false);
    setHasError(true);
  }, []);

  const handleAutoplayBlocked = useCallback(() => {
    setAutoplayBlocked(true);
  }, []);

  useEffect(() => {
    setLoaded(false);
    setHasError(false);
    setAutoplayBlocked(false);
    setManualPlay(false);
    if (eager) setCanRender(true);
  }, [eager, project?.id, project?.url, project?.resourceId]);

  useEffect(() => {
    if (!posterOnly && containerRef.current && pagePlaybackCoordinator) {
      pagePlaybackCoordinator.refresh();
    }
  }, [allowAutoplay, manualPlay, posterOnly]);

  useEffect(() => {
    if (posterOnly || !containerRef.current || !pagePlaybackCoordinator) {
      return undefined;
    }
    return pagePlaybackCoordinator.register(containerRef.current, {
      priority,
      minRatio: threshold,
      eligible: allowAutoplay || manualPlay,
      onVisibility: (visible) => {
        if (visible) setCanRender(true);
      },
      onActive: (active) => {
        if (
          typeof document !== "undefined" &&
          document.visibilityState === "hidden"
        ) {
          setIsVisible(false);
          return;
        }
        setIsVisible(active && (allowAutoplay || manualPlay));
      },
    });
  }, [allowAutoplay, manualPlay, posterOnly, priority, threshold]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") setIsVisible(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const handleManualPlay = useCallback((event) => {
    event.preventDefault();
    event.stopPropagation();
    setCanRender(true);
    setAutoplayBlocked(false);
    setManualPlay(true);
    setIsVisible(true);
  }, []);

  if (!project) {
    return (
      <div
        ref={containerRef}
        className={`smart-video smart-video--empty ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (posterOnly) {
    return (
      <div
        ref={containerRef}
        className={`smart-video smart-video--poster ${className}`}
      >
        <SafeThumbnail
          src={project.thumbnail}
          backup={project.archiveBackup}
          alt={project.title || ""}
          className="smart-video__media"
        />
      </div>
    );
  }

  const shouldPlay = (isVisible && allowAutoplay) || manualPlay;
  const shouldShowPlayButton =
    showPlayAffordance &&
    !hasError &&
    (autoplayBlocked || (!allowAutoplay && !manualPlay && !loaded));

  return (
    <div
      ref={containerRef}
      className={`smart-video ${loaded ? "is-playing" : ""} ${className}`}
      data-playing={shouldPlay && loaded ? "true" : "false"}
    >
      {canRender && (
        <ResilientVideo
          project={project}
          className={`smart-video__media ${loaded ? "is-loaded" : ""}`}
          autoplay={shouldPlay}
          muted={isMuted}
          loop={isLoop}
          playsInline
          preload={canRender ? "metadata" : "none"}
          ambient
          title={project.title || "Project video preview"}
          onReady={handleReady}
          onError={handlePlaybackError}
          onAutoplayBlocked={handleAutoplayBlocked}
        />
      )}

      <SafeThumbnail
        src={project.thumbnail}
        backup={project.archiveBackup}
        alt=""
        className={`smart-video__poster ${loaded && !hasError ? "is-hidden" : ""}`}
        loading={eager ? "eager" : "lazy"}
      />

      {shouldShowPlayButton && (
        <button
          type="button"
          className="smart-video__play-btn"
          onClick={handleManualPlay}
          aria-label={`Play preview of ${project.title || "video"}`}
        >
          <Play size={18} fill="currentColor" aria-hidden="true" />
        </button>
      )}

      {hasError && !hideErrorBadge && (
        <span className="smart-video__error mono" role="status">
          Preview unavailable
        </span>
      )}
    </div>
  );
}
