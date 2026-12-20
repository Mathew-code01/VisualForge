import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { buildVimeoEmbedUrl, getMediaPlatform, resolveVimeoId } from "../utils/media";
import "../styles/components/smart-video.css";

export default function SmartVideo({
  project,
  className = "",
  threshold = 0.35,
  rootMargin = "160px",
  posterOnly = false,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const [isVisible, setIsVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [canRender, setCanRender] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const platform = getMediaPlatform(project);
  const vimeoId = resolveVimeoId(project);
  const displaySettings = project?.displaySettings || {};
  const allowAutoplay = displaySettings.autoplay !== false && !prefersReducedMotion;
  const isMuted = displaySettings.muted !== false;
  const isLoop = displaySettings.loop !== false;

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

  useEffect(() => {
    const video = videoRef.current;
    if (!video || posterOnly) return;

    if (isVisible && allowAutoplay) {
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {});
      }
    } else {
      video.pause();
    }
  }, [isVisible, allowAutoplay, posterOnly]);

  if (!project) {
    return <div ref={containerRef} className={`smart-video smart-video--empty ${className}`} aria-hidden="true" />;
  }

  if (posterOnly || hasError) {
    return (
      <div ref={containerRef} className={`smart-video smart-video--poster ${className}`}>
        {project.thumbnail ? (
          <img
            src={project.thumbnail}
            alt={project.title || ""}
            className="smart-video__media"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="smart-video__fallback" aria-hidden="true" />
        )}
      </div>
    );
  }

  if (platform === "vimeo" && vimeoId) {
    const embedSrc = buildVimeoEmbedUrl(vimeoId, {
      ambient: true,
      autoplay: isVisible && allowAutoplay,
    });

    return (
      <div ref={containerRef} className={`smart-video ${className}`}>
        {project.thumbnail && !loaded && (
          <img
            src={project.thumbnail}
            alt=""
            className="smart-video__poster"
            loading="lazy"
            decoding="async"
          />
        )}
        {canRender && (
          <iframe
            className="smart-video__media"
            src={embedSrc}
            title={project.title || "Project video preview"}
            allow="autoplay; fullscreen; picture-in-picture"
            loading="lazy"
            onLoad={() => setLoaded(true)}
            frameBorder="0"
          />
        )}
        {!loaded && !project.thumbnail && (
          <div className="smart-video__loader" aria-hidden="true">
            <div className="smart-video__shimmer" />
          </div>
        )}
      </div>
    );
  }

  if (!project.url) {
    return (
      <div ref={containerRef} className={`smart-video smart-video--poster ${className}`}>
        {project.thumbnail ? (
          <img
            src={project.thumbnail}
            alt={project.title || ""}
            className="smart-video__media"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="smart-video__fallback" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`smart-video ${className}`}>
      {canRender && (
        <video
          ref={videoRef}
          className={`smart-video__media ${loaded ? "is-loaded" : ""}`}
          src={project.url}
          poster={project.thumbnail || undefined}
          muted={isMuted}
          loop={isLoop}
          playsInline
          preload="metadata"
          onLoadedData={() => setLoaded(true)}
          onError={() => setHasError(true)}
        />
      )}

      {!loaded && project.thumbnail && (
        <img
          src={project.thumbnail}
          alt=""
          className="smart-video__poster"
          loading="lazy"
          decoding="async"
        />
      )}

      {!loaded && !project.thumbnail && (
        <div className="smart-video__loader" aria-hidden="true">
          <div className="smart-video__shimmer" />
        </div>
      )}
    </div>
  );
}
