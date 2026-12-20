import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  Film,
  Mail,
  Play,
  Share2,
} from "lucide-react";

import Seo from "../components/Seo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { db } from "../firebase/config.js";
import {
  buildVimeoEmbedUrl,
  formatDuration,
  getMediaPlatform,
  resolveVimeoId,
  sortProjects,
} from "../utils/media.js";
import "../styles/pages/workdetail.css";

function VideoPlayer({ work }) {
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);

  const platform = getMediaPlatform(work);
  const vimeoId = resolveVimeoId(work);

  useEffect(() => {
    setIsReady(false);
    setHasError(false);
  }, [work?.id, work?.url, work?.resourceId]);

  if ((platform !== "vimeo" && !work?.url) || (platform === "vimeo" && !vimeoId)) {
    return (
      <div className="wd-player__error" role="status">
        Video source unavailable for this project.
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="wd-player__error" role="alert">
        This video could not be loaded. Please try again later.
      </div>
    );
  }

  return (
    <div className={`wd-player ${isReady ? "is-ready" : "is-loading"}`}>
      {!isReady && (
        <div className="wd-player__preloader" role="status">
          <span className="wd-player__preloader-ring" aria-hidden="true" />
          <span className="mono">Loading film…</span>
        </div>
      )}

      {platform === "vimeo" ? (
        <iframe
          src={buildVimeoEmbedUrl(vimeoId, { ambient: false })}
          onLoad={() => setIsReady(true)}
          title={work.title || "Project video"}
          frameBorder="0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          className="wd-player__media"
        />
      ) : (
        <video
          src={work.url}
          poster={work.thumbnail || undefined}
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
    setShareStatus("");
    setShareFallbackUrl("");
    let active = true;

    async function load() {
      try {
        const snapshot = await getDoc(doc(db, "videos", id));
        if (!snapshot.exists()) {
          if (active) setAllWorks([]);
          return;
        }

        const target = selectPublicVideos(
          [{ id: snapshot.id, ...snapshot.data() }],
          "work"
        )[0];

        if (!target) {
          if (active) setAllWorks([]);
          return;
        }
        if (active) setAllWorks([target]);

        try {
          const videos = await getVideos();
          if (active) {
            const visible = sortProjects(selectPublicVideos(videos, "work"), "newest");
            const withoutTarget = visible.filter((item) => item.id !== id);
            setAllWorks([target, ...withoutTarget]);
          }
        } catch (relatedError) {
          console.warn("Related projects could not be loaded:", relatedError);
        }
      } catch (error) {
        if (active) {
          console.error("Failed to fetch work detail:", error);
          setAllWorks([]);
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id]);

  const { work, prevWork, nextWork, recommended } = useMemo(() => {
    const index = allWorks.findIndex((item) => item.id === id);
    if (index === -1) {
      return { work: null, prevWork: null, nextWork: null, recommended: [] };
    }

    const current = allWorks[index];
    const others = allWorks.filter((item) => item.id !== id);
    const sameCategory = others.filter(
      (item) => current.category && item.category === current.category
    );
    const rest = others.filter(
      (item) => !current.category || item.category !== current.category
    );

    return {
      work: current,
      prevWork: allWorks[index - 1] || null,
      nextWork: allWorks[index + 1] || null,
      recommended: [...sameCategory, ...rest].slice(0, 3),
    };
  }, [id, allWorks]);

  const videoJsonLd = useMemo(() => {
    if (!work) return null;
    return {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: work.title || "Big Day Film",
      description:
        work.description ||
        `Video project${work.category ? ` in ${work.category}` : ""} by Big Day.`,
      thumbnailUrl: work.thumbnail || "https://bigdayma.com/og-image.png",
      contentUrl: work.url || undefined,
      url: `https://bigdayma.com/work/${work.id}`,
    };
  }, [work]);

  const handleShare = async () => {
    const url = window.location.href;
    setShareFallbackUrl("");
    try {
      if (navigator.share) {
        await navigator.share({ title: work?.title || "Big Day Film", url });
        setShareStatus("Share options opened.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareStatus("Project link copied to clipboard.");
      } else {
        setShareFallbackUrl(url);
        setShareStatus("Select and copy the project link below.");
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
      setShareFallbackUrl(url);
      setShareStatus("Copy the project link below to share.");
    }
  };

  if (loading) {
    return (
      <div className="wd-state" data-theme="dark">
        <Seo title="Loading film — Big Day" path={`/work/${id}`} />
        <span className="eyebrow">Big Day Archive</span>
        <p className="wd-state__text mono" role="status">
          Retrieving film…
        </p>
      </div>
    );
  }

  if (!work) {
    return (
      <div className="wd-state" data-theme="dark">
        <Seo
          title={loadError ? "Project unavailable — Big Day" : "Project not found — Big Day"}
          path={`/work/${id}`}
          noIndex
        />
        <div className="wd-state__inner">
          <span className="eyebrow">Work</span>
          <h1>{loadError ? "Project unavailable." : "Project not found."}</h1>
          <p className="wd-state__desc">
            {loadError
              ? "Project details could not be loaded right now. Check your connection and try again."
              : "This film may have been removed or is not published in the public archive."}
          </p>
          <button
            type="button"
            onClick={() => navigate("/work")}
            className="btn btn-primary"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Return to Work
          </button>
        </div>
      </div>
    );
  }

  const durationFormatted = formatDuration(work.duration);
  const specRows = [
    ["Category", work.category],
    ["Client", work.client || work.clientName],
    ["Year", work.year],
    ["Resolution", work.resolution],
    ["Duration", durationFormatted],
    ["Format", work.platform ? work.platform.toUpperCase() : ""],
  ].filter(([, value]) => Boolean(value));

  return (
    <div className="wd">
      <Seo
        title={`${work.title || "Project"} — Big Day`}
        description={
          work.description ||
          `Watch ${work.title || "this film"}${
            work.category ? ` — ${work.category}` : ""
          } by Big Day.`
        }
        image={work.thumbnail || undefined}
        path={`/work/${work.id}`}
        type="video.other"
        jsonLd={videoJsonLd}
      />

      <nav className="wd-actionbar" data-theme="dark" aria-label="Project navigation">
        <div className="wd-actionbar__inner">
          <Link to="/work" className="wd-actionbar__back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Work</span>
          </Link>

          <span className="wd-actionbar__tag mono">
            {[work.category, work.year].filter(Boolean).join(" · ") || "Selected Film"}
          </span>

          <Link
            to={`/contact?project=${encodeURIComponent(work.title || "")}`}
            className="wd-actionbar__cta"
          >
            <span>Enquire</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </nav>

      <section className="wd-theater" data-theme="dark">
        <div className="wd-theater__shell">
          <div className="wd-theater__frame">
            <VideoPlayer work={work} />
          </div>

          <div className="wd-details">
            <div className="wd-details__main">
              <div className="wd-pills">
                {work.resolution && (
                  <span className="wd-pill mono">
                    <Film size={13} aria-hidden="true" />
                    {work.resolution}
                  </span>
                )}
                {durationFormatted && (
                  <span className="wd-pill mono">
                    <Clock size={13} aria-hidden="true" />
                    {durationFormatted}
                  </span>
                )}
                {work.year && (
                  <span className="wd-pill mono">
                    <Calendar size={13} aria-hidden="true" />
                    {work.year}
                  </span>
                )}
              </div>

              <h1 className="wd-title">{work.title || "Untitled Film"}</h1>

              {work.description && (
                <p className="wd-description">{work.description}</p>
              )}

              {Array.isArray(work.tags) && work.tags.length > 0 && (
                <div className="wd-tags" aria-label="Project tags">
                  {work.tags.map((tag) => (
                    <span className="wd-tag mono" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="wd-actions">
                <Link
                  to={`/contact?project=${encodeURIComponent(work.title || "")}`}
                  className="btn btn-primary"
                >
                  Start a similar project
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <a
                  href={`mailto:studio@bigday.com?subject=${encodeURIComponent(
                    `Booking enquiry: ${work.title || "Film project"}`
                  )}`}
                  className="btn btn-secondary"
                >
                  <Mail size={15} aria-hidden="true" />
                  Email Studio
                </a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleShare}
                >
                  <Share2 size={15} aria-hidden="true" />
                  Share
                </button>
              </div>

              {shareStatus && (
                <p className="wd-share-status" role="status">
                  {shareStatus}
                </p>
              )}
              {shareFallbackUrl && (
                <input
                  className="wd-share-link mono"
                  aria-label="Project share link"
                  readOnly
                  value={shareFallbackUrl}
                  onFocus={(event) => event.currentTarget.select()}
                />
              )}
            </div>

            {specRows.length > 0 && (
              <aside className="wd-specs" aria-label="Project specifications">
                <h2>Project Details</h2>
                <dl className="wd-specs__list">
                  {specRows.map(([label, value]) => (
                    <div className="wd-specs__row" key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            )}
          </div>
        </div>
      </section>

      {recommended.length > 0 && (
        <section className="wd-related" data-theme="light">
          <div className="wd-related__shell">
            <div className="wd-related__head">
              <div>
                <p className="eyebrow">Continue watching</p>
                <h2>
                  More from the <em>archive.</em>
                </h2>
              </div>
              <Link to="/work" className="vf-link">
                All work <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="wd-related__grid">
              {recommended.map((item) => (
                <Link
                  key={item.id}
                  to={`/work/${item.id}`}
                  className="wd-related__card"
                >
                  <div className="wd-related__thumb">
                    {item.thumbnail ? (
                      <img src={item.thumbnail} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <div className="wd-related__placeholder" aria-hidden="true" />
                    )}
                    <span className="wd-related__play" aria-hidden="true">
                      <Play size={14} fill="currentColor" />
                    </span>
                  </div>
                  <h3>{item.title || "Untitled Film"}</h3>
                  {item.category && <p>{item.category}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {(prevWork || nextWork) && (
        <nav className="wd-pagination" data-theme="light" aria-label="Adjacent films">
          <div className="wd-pagination__grid">
            {prevWork ? (
              <Link to={`/work/${prevWork.id}`} className="wd-pagination__link">
                <span className="wd-pagination__dir mono">
                  <ArrowLeft size={14} aria-hidden="true" /> Previous
                </span>
                <span className="wd-pagination__name">
                  {prevWork.title || "Untitled"}
                </span>
              </Link>
            ) : (
              <span aria-hidden="true" />
            )}

            {nextWork ? (
              <Link
                to={`/work/${nextWork.id}`}
                className="wd-pagination__link wd-pagination__link--next"
              >
                <span className="wd-pagination__dir mono">
                  Next <ArrowRight size={14} aria-hidden="true" />
                </span>
                <span className="wd-pagination__name">
                  {nextWork.title || "Untitled"}
                </span>
              </Link>
            ) : (
              <span aria-hidden="true" />
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
