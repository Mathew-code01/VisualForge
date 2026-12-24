import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Film,
  Mail,
  Share2,
} from "lucide-react";

import Seo from "../components/Seo";
import FilmPlayer from "../components/work/FilmPlayer";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { db } from "../firebase/config.js";
import useSiteContent from "../hooks/useSiteContent.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import { describeFormat, getAspectCss, getOrientation } from "../utils/orientation.js";
import {
  getArchivePosition,
  getRelatedProjects,
} from "../utils/projectNavigation.js";
import "../styles/pages/workdetail.css";

const pad = (value) => String(value).padStart(2, "0");

/** Real poster when one exists, otherwise a deliberate fallback (never a blank box). */
function Poster({ project, className = "" }) {
  if (project?.thumbnail) {
    return (
      <img
        className={className}
        src={project.thumbnail}
        alt=""
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <div className={`wd-poster-fallback ${className}`} aria-hidden="true">
      <Film size={28} />
    </div>
  );
}

export default function WorkDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const content = useSiteContent();

  const [archive, setArchive] = useState([]);
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [shareFallbackUrl, setShareFallbackUrl] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    setTarget(null);
    setArchive([]);
    setShareStatus("");
    setShareFallbackUrl("");

    async function load() {
      try {
        const snapshot = await getDoc(doc(db, "videos", id));
        if (!snapshot.exists()) return;

        // Same visibility policy as the archive: a film that is not public
        // must not be reachable by guessing its URL.
        const current = selectPublicVideos(
          [{ id: snapshot.id, ...snapshot.data() }],
          "work"
        )[0];
        if (!current) return;
        if (active) {
          setTarget(current);
          setArchive([current]);
        }

        try {
          const all = await getVideos();
          if (!active) return;
          const visible = sortProjects(selectPublicVideos(all, "work"), "newest");
          // Use the archive's own copy of this film when present so its
          // position is real; fall back to the directly-fetched document.
          setArchive(
            visible.some((item) => item.id === current.id)
              ? visible
              : [current, ...visible]
          );
        } catch (relatedError) {
          console.warn("Archive navigation could not be loaded:", relatedError);
        }
      } catch (error) {
        if (active) {
          console.error("Failed to fetch work detail:", error);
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

  const { work, position, related } = useMemo(() => {
    const current = archive.find((item) => item.id === id) || target;
    if (!current) return { work: null, position: null, related: [] };

    const pos = getArchivePosition(archive, id);
    const exclude = [pos.prev?.id, pos.next?.id].filter(Boolean);
    return {
      work: current,
      position: pos,
      related: getRelatedProjects(archive, current, { limit: 3, exclude }),
    };
  }, [archive, target, id]);

  const prevWork = position?.prev || null;
  const nextWork = position?.next || null;

  // ←/→ move through the archive. Ignored while typing and while the native
  // video element has focus, because there the arrow keys seek the video.
  useEffect(() => {
    if (!prevWork && !nextWork) return undefined;
    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (
        event.target?.closest?.(
          "input, textarea, select, video, [contenteditable='true']"
        )
      ) {
        return;
      }
      if (event.key === "ArrowLeft" && prevWork) {
        navigate(`/work/${prevWork.id}`);
      } else if (event.key === "ArrowRight" && nextWork) {
        navigate(`/work/${nextWork.id}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prevWork, nextWork, navigate]);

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
          <p className="wd-eyebrow">Archive</p>
          <h1>{loadError ? "Project unavailable." : "Project not found."}</h1>
          <p className="wd-state__desc">
            {loadError
              ? "Project details could not be loaded right now. Check your connection and try again."
              : "This film may have been removed or is not published in the public archive."}
          </p>
          <Link to="/work" className="btn btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Return to the archive
          </Link>
        </div>
      </div>
    );
  }

  const durationLabel = formatDuration(work.duration);
  const clientName = work.client || work.clientName;
  const tags = Array.isArray(work.tags) ? work.tags.filter(Boolean) : [];
  const bookingEmail = content?.contact?.bookingEmail || content?.contact?.email || "";
  const hasPosition = position && position.index !== -1 && position.total > 1;

  // Only facts a visitor cares about. Hosting details (Vimeo / Publitio) are
  // an implementation detail and are intentionally not shown.
  const specRows = [
    ["Category", work.category],
    ["Client", clientName],
    ["Year", work.year],
    ["Resolution", work.resolution],
    ["Format", describeFormat(work)],
    ["Duration", durationLabel],
  ].filter(([, value]) => Boolean(value));

  return (
    <div
      className="wd"
      style={/^#[0-9a-f]{6}$/i.test(work.accent || "") ? { "--project-accent": work.accent } : undefined}
    >
      <Seo
        title={`${work.title || "Project"} — Big Day`}
        description={
          work.description ||
          `Watch ${work.title || "this film"}${work.category ? ` — ${work.category}` : ""} by Big Day.`
        }
        image={work.thumbnail || undefined}
        path={`/work/${work.id}`}
        type="video.other"
        jsonLd={videoJsonLd}
      />

      {/* ── Theatre ─────────────────────────────────────────────── */}
      <section className="wd-theatre" data-theme="dark" data-orientation={getOrientation(work)} aria-label="Film viewer">
        {work.thumbnail && (
          <img
            className="wd-theatre__ambient"
            src={work.thumbnail}
            alt=""
            aria-hidden="true"
            decoding="async"
          />
        )}
        <div className="wd-theatre__shell">
          <nav className="wd-crumbs" aria-label="Breadcrumb">
            <Link to="/work" className="wd-crumbs__back">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Archive</span>
            </Link>
            {work.category && <span className="wd-crumbs__trail">{work.category}</span>}
            {hasPosition && (
              <span className="wd-crumbs__index mono" aria-label={`Film ${position.index + 1} of ${position.total}`}>
                {pad(position.index + 1)} / {pad(position.total)}
              </span>
            )}
          </nav>

          <div className="wd-stage">
          <div className="wd-screen">
            <FilmPlayer work={work} />
          </div>

          <div className="wd-slate">
            <div className="wd-slate__main">
              <p className="wd-eyebrow">
                {[work.category, work.year].filter(Boolean).join(" · ") || "Selected film"}
              </p>
              <h1 className="wd-title">{work.title || "Untitled film"}</h1>
              {work.description && <p className="wd-description">{work.description}</p>}

              {tags.length > 0 && (
                <ul className="wd-tags" aria-label="Project tags">
                  {tags.map((tag) => (
                    <li className="wd-tag" key={tag}>
                      {tag}
                    </li>
                  ))}
                </ul>
              )}

              <div className="wd-actions">
                <Link
                  to={`/contact?project=${encodeURIComponent(work.title || "")}`}
                  className="btn btn-primary"
                >
                  Start a similar project
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                {bookingEmail && (
                  <a
                    className="btn btn-secondary"
                    href={`mailto:${bookingEmail}?subject=${encodeURIComponent(
                      `Enquiry: ${work.title || "Film project"}`
                    )}`}
                  >
                    <Mail size={15} aria-hidden="true" />
                    Email the studio
                  </a>
                )}
                <button type="button" className="btn btn-secondary" onClick={handleShare}>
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
              <aside className="wd-specs" aria-label="Project details">
                <h2 className="wd-specs__title">Project details</h2>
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
        </div>
      </section>

      {/* ── Continue through the archive ────────────────────────── */}
      {(nextWork || prevWork) && (
        <nav className="wd-next" data-theme="dark" aria-label="Continue through the archive">
          <div className="wd-next__shell">
            {nextWork && (
              <Link
                to={`/work/${nextWork.id}`}
                className="wd-next__card"
                aria-keyshortcuts="ArrowRight"
              >
                <div
                  className="wd-next__poster"
                  style={{ aspectRatio: getAspectCss(nextWork) }}
                >
                  <Poster project={nextWork} />
                </div>
                <div className="wd-next__copy">
                  <span className="wd-next__label mono">
                    Next film{position?.index >= 0 && ` · ${pad(((position.index + 1) % position.total) + 1)} / ${pad(position.total)}`}
                  </span>
                  <span className="wd-next__name">{nextWork.title || "Untitled film"}</span>
                  {nextWork.category && <span className="wd-next__meta">{nextWork.category}</span>}
                  <span className="wd-next__go">
                    Watch <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            )}

            {prevWork && prevWork.id !== nextWork?.id && (
              <Link
                to={`/work/${prevWork.id}`}
                className="wd-next__prev"
                aria-keyshortcuts="ArrowLeft"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>
                  <span className="wd-next__label mono">Previous film</span>
                  <span className="wd-next__prev-name">{prevWork.title || "Untitled film"}</span>
                </span>
              </Link>
            )}
          </div>
          <p className="wd-next__hint mono" aria-hidden="true">
            ← → to move between films
          </p>
        </nav>
      )}

      {/* ── Related ─────────────────────────────────────────────── */}
      {related.length > 0 && (
        <section className="wd-related" data-theme="light" aria-labelledby="wd-related-heading">
          <div className="wd-related__shell">
            <div className="wd-related__head">
              <div>
                <p className="wd-eyebrow wd-eyebrow--light">More to watch</p>
                <h2 id="wd-related-heading">
                  {work.category ? `More like this` : `From the archive`}
                </h2>
              </div>
              <Link to="/work" className="vf-link">
                Full archive <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <ul className="wd-related__grid">
              {related.map((item) => {
                const duration = formatDuration(item.duration);
                return (
                  <li key={item.id}>
                    <Link to={`/work/${item.id}`} className="wd-related__card">
                      <div
                        className="wd-related__thumb"
                        style={{ aspectRatio: getAspectCss(item) }}
                      >
                        <Poster project={item} />
                        {duration && <span className="wd-related__dur mono">{duration}</span>}
                      </div>
                      <div className="wd-related__caption">
                        <h3>{item.title || "Untitled film"}</h3>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </div>
                      {item.category && <p>{item.category}</p>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
