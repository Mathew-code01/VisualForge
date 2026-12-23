import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { getAspectCss } from "../../utils/orientation.js";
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

  const platform = getMediaPlatform(work);
  const vimeoId = resolveVimeoId(work);
  const hasSource = platform === "vimeo" ? Boolean(vimeoId) : Boolean(work?.url);

  useEffect(() => {
    setIsReady(false);
    setHasError(false);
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
      <div className="wd-player wd-player--unavailable" style={{ aspectRatio: getAspectCss(work) }}>
        {poster}
        <div className="wd-player__notice" role={hasError ? "alert" : "status"}>
          <p>
            {hasError
              ? "This film could not be loaded right now."
              : "The video source for this film is unavailable."}
          </p>
          {platform === "vimeo" && vimeoId && (
            <a
              className="btn btn-secondary"
              href={`https://vimeo.com/${vimeoId}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Watch on Vimeo <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`wd-player ${isReady ? "is-ready" : "is-loading"}`} style={{ aspectRatio: getAspectCss(work) }}>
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
        <div className="wd-player__loading" role="status">
          <span className="wd-player__ring" aria-hidden="true" />
          <span className="mono">Loading film…</span>
        </div>
      </div>
    </div>
  );
}
