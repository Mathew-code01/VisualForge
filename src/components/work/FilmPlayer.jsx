import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { getAspectCss, getOrientation } from "../../utils/orientation.js";
import {
  buildVimeoEmbedUrl,
  getMediaPlatform,
  resolveVimeoId,
} from "../../utils/media.js";

/**
 * The film viewer used on project detail pages.
 *
 * - Vimeo films use the official player (full controls, fullscreen).
 * - Other films use a native <video> with browser controls.
 * - While loading, the real poster is shown. There is deliberately no play
 *   overlay: the provider's own controls are the only play affordance, so
 *   nothing on screen promises an action it cannot perform.
 */
export default function FilmPlayer({ work }) {
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [loadTimedOut, setLoadTimedOut] = useState(false);

  const platform = getMediaPlatform(work);
  const vimeoId = resolveVimeoId(work);
  const hasSource = platform === "vimeo" ? Boolean(vimeoId) : Boolean(work?.url);
  const fallbackUrl =
    platform === "vimeo" && vimeoId ? `https://vimeo.com/${vimeoId}` : work?.url;

  useEffect(() => {
    setIsReady(false);
    setHasError(false);
    setLoadTimedOut(false);
    const timer = window.setTimeout(() => setLoadTimedOut(true), 12000);
    return () => window.clearTimeout(timer);
  }, [work?.id, work?.url, work?.resourceId]);

  const poster = work?.thumbnail ? (
    <img
      className="wd-player__poster"
      src={work.thumbnail}
      alt=""
      decoding="async"
    />
  ) : null;

  if (!hasSource || hasError) {
    return (
      <div className="wd-player wd-player--unavailable" data-orientation={getOrientation(work)} style={{ aspectRatio: getAspectCss(work) }}>
        {poster}
        <div className="wd-player__notice" role={hasError ? "alert" : "status"}>
          <p>
            {hasError
              ? "This film could not be loaded right now."
              : "The video source for this film is unavailable."}
          </p>
          {fallbackUrl && (
            <a
              className="btn btn-secondary"
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {platform === "vimeo" ? "Watch on Vimeo" : "Open video source"}{" "}
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`wd-player ${isReady ? "is-ready" : "is-loading"}`} data-orientation={getOrientation(work)} style={{ aspectRatio: getAspectCss(work) }}>
      {platform === "vimeo" ? (
        <iframe
          key={vimeoId}
          className="wd-player__media"
          src={buildVimeoEmbedUrl(vimeoId, { ambient: false })}
          title={work.title ? `${work.title} — film` : "Project film"}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          onLoad={() => setIsReady(true)}
        />
      ) : (
        <video
          key={work.url}
          className="wd-player__media"
          src={work.url}
          poster={work.thumbnail || undefined}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={() => setIsReady(true)}
          onLoadedData={() => setIsReady(true)}
          onError={() => setHasError(true)}
        />
      )}

      {/* Sits above the media but never captures input, so the provider's
          own controls stay reachable even if a load event never fires. */}
      <div className="wd-player__veil" aria-hidden={isReady} hidden={isReady}>
        {poster}
        {loadTimedOut ? (
          <div className="wd-player__timeout" role="status">
            <span className="mono">The player is taking longer than expected.</span>
            {fallbackUrl && (
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {platform === "vimeo" ? "Open on Vimeo" : "Open video source"}
              </a>
            )}
          </div>
        ) : (
          <div className="wd-player__loading" role="status">
            <span className="wd-player__ring" aria-hidden="true" />
            <span className="mono">Loading film…</span>
          </div>
        )}
      </div>
    </div>
  );
}
