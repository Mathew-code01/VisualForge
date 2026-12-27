import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import ResilientVideo from "./ResilientVideo.jsx";
import SafeThumbnail from "./SafeThumbnail.jsx";
import "../styles/components/smart-video.css";

export default function SmartVideo({
  project,
  className = "",
  threshold = 0.35,
  rootMargin = "160px",
  posterOnly = false,
}) {
  const containerRef = useRef(null);

  const [isVisible, setIsVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [canRender, setCanRender] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const displaySettings = project?.displaySettings || {};
  const allowAutoplay = displaySettings.autoplay !== false && !prefersReducedMotion;
  const isMuted = displaySettings.muted !== false;
  const isLoop = displaySettings.loop !== false;
  const handleReady = useCallback(() => setLoaded(true), []);
  const handlePlaybackError = useCallback(() => {
    setLoaded(false);
    setHasError(true);
  }, []);

  useEffect(() => {
    setLoaded(false);
    setHasError(false);
  }, [project?.id, project?.url, project?.resourceId]);

  useEffect(() => {
    if (posterOnly || !containerRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCanRender(true);
          setIsVisible(allowAutoplay);
        } else {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [threshold, rootMargin, allowAutoplay, posterOnly]);

  if (!project) {
    return <div ref={containerRef} className={`smart-video smart-video--empty ${className}`} aria-hidden="true" />;
  }

  if (posterOnly) {
    return (
      <div ref={containerRef} className={`smart-video smart-video--poster ${className}`}>
        <SafeThumbnail
          src={project.thumbnail}
          backup={project.archiveBackup}
          alt={project.title || ""}
          className="smart-video__media"
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`smart-video ${className}`}>
      {canRender && (
        <ResilientVideo
          project={project}
          className={`smart-video__media ${loaded ? "is-loaded" : ""}`}
          autoplay={isVisible && allowAutoplay}
          muted={isMuted}
          loop={isLoop}
          playsInline
          preload="metadata"
          ambient
          title={project.title || "Project video preview"}
          onReady={handleReady}
          onError={handlePlaybackError}
        />
      )}

      {hasError && (
        <span className="smart-video__error mono" role="status">
          Preview temporarily unavailable
        </span>
      )}

      {!loaded && (
        <SafeThumbnail
          src={project.thumbnail}
          backup={project.archiveBackup}
          alt=""
          className="smart-video__poster"
        />
      )}

    </div>
  );
}
