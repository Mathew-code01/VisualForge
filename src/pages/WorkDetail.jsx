// src/pages/WorkDetail.jsx

// src/pages/WorkDetail.jsx
// src/pages/WorkDetail.jsx

// src/pages/WorkDetail.jsx

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import {
  FiArrowLeft,
  FiArrowRight,
  FiMail,
  FiPlay,
  FiShare2,
} from "react-icons/fi";
import {
  MdOutlineHighQuality,
  MdAccessTime,
  MdCalendarToday,
} from "react-icons/md";

import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { db } from "../firebase/config.js";
import "../styles/pages/workdetail.css";

function formatDuration(duration) {
  const seconds = Number(duration);
  if (!Number.isFinite(seconds) || seconds < 0) return duration || "";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

/* ================================================================
   VIDEO PLAYER
   Full player with native controls — distinct from the muted
   autoplay SmartVideo previews used on the Work index.
================================================================ */

function VideoPlayer({ work }) {
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const isVimeo = work?.platform?.toLowerCase() === "vimeo" || work?.url?.includes("vimeo.com");
  const vimeoId = work?.resourceId || work?.url?.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];

  if ((!isVimeo && !work?.url) || (isVimeo && !vimeoId)) {
    return <div className="wd-player__error" role="status">Video source unavailable.</div>;
  }

  if (hasError) {
    return <div className="wd-player__error" role="alert">This video could not be loaded. Please try again later.</div>;
  }

  return (
    <div className={`wd-player ${isReady ? "is-ready" : "is-loading"}`}>
      {!isReady && (
        <div className="wd-player__preloader">
          <span className="wd-player__preloader-ring" aria-hidden="true" />
          <span className="mono">Buffering master…</span>
        </div>
      )}

      {isVimeo ? (
        <iframe
          src={`https://player.vimeo.com/video/${vimeoId}?badge=0&autopause=0`}
          onLoad={() => setIsReady(true)}
          title={work.title || "Project video"}
          frameBorder="0"
          allow="fullscreen; picture-in-picture"
          loading="lazy"
          allowFullScreen
          className="wd-player__media"
        />
      ) : (
        <video
          src={work.url}
          poster={work.thumbnail}
          onLoadedData={() => setIsReady(true)}
          onError={() => setHasError(true)}
          className="wd-player__media"
          controls
          playsInline
          preload="metadata"
        />
      )}
    </div>
  );
}

/* ================================================================
   PAGE
================================================================ */

export default function WorkDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [allWorks, setAllWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [shareFallbackUrl, setShareFallbackUrl] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    setAllWorks([]);
    const controller = new AbortController();

    async function load() {
      try {
        const snapshot = await getDoc(doc(db, "videos", id));
        if (!snapshot.exists()) {
          if (!controller.signal.aborted) setAllWorks([]);
          return;
        }

        const target = selectPublicVideos([{ id: snapshot.id, ...snapshot.data() }], "work")[0];
        if (!target) {
          if (!controller.signal.aborted) setAllWorks([]);
          return;
        }
        if (!controller.signal.aborted) setAllWorks([target]);

        try {
          const videos = await getVideos();
          if (!controller.signal.aborted) {
            const visible = selectPublicVideos(videos, "work");
            const withoutTarget = visible.filter((item) => item.id !== id);
            setAllWorks([target, ...withoutTarget]);
          }
        } catch (relatedError) {
          console.warn("Related projects could not be loaded:", relatedError);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to fetch works:", error);
          setAllWorks([]);
          setLoadError(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [id]);

  const { work, prevWork, nextWork, recommended } = useMemo(() => {
    const index = allWorks.findIndex((w) => w.id === id);

    if (index === -1) {
      return { work: null, prevWork: null, nextWork: null, recommended: [] };
    }

    return {
      work: allWorks[index],
      prevWork: allWorks[index - 1] || null,
      nextWork: allWorks[index + 1] || null,
      recommended: allWorks.filter((w) => w.id !== id).slice(0, 3),
    };
  }, [id, allWorks]);

  const handleShare = async () => {
    const url = window.location.href;
    setShareFallbackUrl("");
    try {
      if (navigator.share) {
        await navigator.share({ title: work?.title || "Project", url });
        setShareStatus("Share options opened.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareStatus("Project link copied.");
      } else {
        setShareFallbackUrl(url);
        setShareStatus("Select the project link below and copy it.");
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
      setShareFallbackUrl(url);
      setShareStatus("Sharing is unavailable here. Select and copy the project link below.");
    }
  };

  /* ============================================================
     LOADING STATE
  ============================================================ */

  if (loading) {
    return (
      <div className="wd-loader theme-dark" data-theme="dark">
        <span className="eyebrow">Big Day</span>
        <p className="wd-loader__text mono">Retrieving asset…</p>
      </div>
    );
  }

  /* ============================================================
     NOT FOUND
  ============================================================ */

  if (!work) {
    return (
      <div className="wd-notfound theme-dark" data-theme="dark">
        <div className="container wd-notfound__inner">
          <span className="eyebrow">Work</span>
          <h1 className="wd-notfound__title">{loadError ? "Project unavailable." : "Project not found."}</h1>
          <p className="wd-notfound__text">
            {loadError
              ? "Project details could not be loaded. Check your connection and try again."
              : "This project may have been removed or is not available in the public archive."}
          </p>

          <button type="button" onClick={() => navigate("/work")} className="btn btn-primary">
            <FiArrowLeft aria-hidden="true" />
            Return to Work
          </button>
        </div>
      </div>
    );
  }

  /* ============================================================
     DETAIL PAGE
  ============================================================ */

  return (
    <main className="wd">
      {/* ==========================================================
          ACTION BAR (dark)
      ========================================================== */}

      <nav className="wd-actionbar theme-dark" data-theme="dark" aria-label="Project navigation">
        <div className="container wd-actionbar__inner">
          <button type="button" onClick={() => navigate("/work")} className="wd-actionbar__link">
            <FiArrowLeft aria-hidden="true" />
            Index
          </button>

          <span className="wd-actionbar__tag mono">
            {[work.category, work.year].filter(Boolean).join(" · ") || "Selected Work"}
          </span>

          <a
            href={`mailto:studio@bigday.com?subject=Booking: ${work.title || "Project"}`}
            className="wd-actionbar__link wd-actionbar__link--highlight"
          >
            <FiMail aria-hidden="true" />
            Booking
          </a>
        </div>
      </nav>

      {/* ==========================================================
          THEATER + INFO (dark)
      ========================================================== */}

      <section className="wd-theater theme-dark" data-theme="dark">
        <div className="container wd-theater__grid">
          <div className="wd-theater__main">
            <div className="wd-theater__frame media-frame">
              <VideoPlayer work={work} />
            </div>

            <div className="wd-theater__pills">
              {work.resolution && <span className="wd-pill">
                <MdOutlineHighQuality aria-hidden="true" />
                {work.resolution}
              </span>}
              {work.duration && <span className="wd-pill">
                <MdAccessTime aria-hidden="true" />
                {formatDuration(work.duration)}
              </span>}
              {work.year && <span className="wd-pill">
                <MdCalendarToday aria-hidden="true" />
                {work.year}
              </span>}
            </div>

            <div className="wd-info">
              <h1 className="wd-info__title">{work.title || "Untitled Project"}</h1>

              {work.description && <p className="wd-info__description">{work.description}</p>}

              <div className="wd-info__actions">
                <a
                  href={`mailto:studio@bigday.com?subject=Booking: ${work.title || "Project"}`}
                  className="btn btn-primary btn-lg wd-info__cta"
                >
                  Start a Project
                  <FiArrowRight aria-hidden="true" />
                </a>
                <button type="button" className="btn btn-secondary btn-lg" onClick={handleShare}>
                  Share Project <FiShare2 aria-hidden="true" />
                </button>
              </div>
              {shareStatus && <p className="wd-share-status" role="status">{shareStatus}</p>}
              {shareFallbackUrl && <input
                className="wd-share-link"
                aria-label="Project share link"
                readOnly
                value={shareFallbackUrl}
                onFocus={(event) => event.currentTarget.select()}
              />}
            </div>
          </div>

          <aside className="wd-sidebar">
            <div className="wd-sidebar__card surface">
              <h4 className="wd-sidebar__label">Technical Specs</h4>

              {[
                ["Category", work.category],
                ["Client", work.client || work.clientName],
                ["Year", work.year],
                ["Resolution", work.resolution],
                ["Duration", work.duration != null && work.duration !== "" ? formatDuration(work.duration) : ""],
              ].filter(([, value]) => value).map(([label, value]) => (
                <div className="wd-sidebar__row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            {recommended.length > 0 && (
              <div className="wd-sidebar__card wd-sidebar__card--suggestions surface">
                <h4 className="wd-sidebar__label">Discover More</h4>

                <div className="wd-suggestions">
                  {recommended.map((item) => (
                    <Link key={item.id} to={`/work/${item.id}`} className="wd-suggestion">
                      <div className="wd-suggestion__thumb">
                        {item.thumbnail ? (
                          <img src={item.thumbnail} alt="" loading="lazy" />
                        ) : (
                          <span className="wd-suggestion__thumb-fallback" aria-hidden="true">
                            <FiPlay />
                          </span>
                        )}
                      </div>

                      <div className="wd-suggestion__meta">
                        <h6>{item.title || "Untitled"}</h6>
                        <p>{item.category || "Selected Work"}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* ==========================================================
          PAGINATION (light)
      ========================================================== */}

      <footer className="wd-pagination theme-light" data-theme="light">
        <div className="container wd-pagination__grid">
          {prevWork ? (
            <Link to={`/work/${prevWork.id}`} className="wd-pagination__link">
              <span className="wd-pagination__dir">
                <FiArrowLeft aria-hidden="true" />
                Previous
              </span>
              <span className="wd-pagination__name">{prevWork.title || "Untitled"}</span>
            </Link>
          ) : (
            <span className="wd-pagination__spacer" aria-hidden="true" />
          )}

          {nextWork ? (
            <Link to={`/work/${nextWork.id}`} className="wd-pagination__link wd-pagination__link--next">
              <span className="wd-pagination__dir">
                Next
                <FiArrowRight aria-hidden="true" />
              </span>
              <span className="wd-pagination__name">{nextWork.title || "Untitled"}</span>
            </Link>
          ) : (
            <span className="wd-pagination__spacer" aria-hidden="true" />
          )}
        </div>
      </footer>
    </main>
  );
}
