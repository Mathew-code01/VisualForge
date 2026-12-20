import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Play, RotateCcw, Search } from "lucide-react";

import SmartVideo from "../components/SmartVideo";
import Seo from "../components/Seo";
import PerspectiveStage from "../components/motion/PerspectiveStage";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { filterProjects, formatDuration, sortProjects } from "../utils/media.js";
import { staggerContainer, staggerItem } from "../utils/motion.js";

import "../styles/pages/work.css";

const PAGE_SIZE = 9;

function WorkCard({ project, index }) {
  const number = String(index + 1).padStart(2, "0");
  const durationLabel = formatDuration(project.duration);

  return (
    <article className="work-card">
      <Link
        to={`/work/${project.id}`}
        className="work-card__link"
        aria-label={`Watch ${project.title || `Project ${number}`}`}
      >
        <div className="work-card__media">
          <SmartVideo project={project} posterOnly className="work-card__poster" />
          <div className="work-card__scrim" aria-hidden="true" />

          <span className="work-card__index mono">{number}</span>
          {durationLabel && (
            <span className="work-card__duration mono">{durationLabel}</span>
          )}

          <span className="work-card__play" aria-hidden="true">
            <Play size={16} fill="currentColor" />
          </span>
        </div>

        <div className="work-card__body">
          <div className="work-card__title-row">
            <h3 className="work-card__title">{project.title || `Untitled Film ${number}`}</h3>
            <ArrowUpRight size={17} className="work-card__arrow" aria-hidden="true" />
          </div>

          <div className="work-card__meta">
            {project.category && <span>{project.category}</span>}
            {(project.client || project.clientName) && (
              <span>{project.client || project.clientName}</span>
            )}
            {project.resolution && <span className="mono">{project.resolution}</span>}
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function Work() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "All";

  const [videos, setVideos] = useState([]);
  const [status, setStatus] = useState("loading");
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const loadArchive = useCallback(async () => {
    setStatus("loading");
    try {
      const result = await getVideos();
      setVideos(selectPublicVideos(result, "work"));
      setStatus("ready");
    } catch (error) {
      console.error("Work video load failed:", error);
      setVideos([]);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadArchive();
  }, [loadArchive]);

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat) {
      setActiveCategory(paramCat);
    }
  }, [searchParams]);

  const ordered = useMemo(() => sortProjects(videos, "newest"), [videos]);

  const spotlightProject = useMemo(() => {
    if (!ordered.length) return null;
    const heroMatch = ordered.find(
      (item) =>
        Array.isArray(item.placement) &&
        item.placement.some((p) => p?.section === "work" && p?.position === "hero")
    );
    if (heroMatch) return heroMatch;
    return ordered.find((item) => item.featured) || ordered[0];
  }, [ordered]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(ordered.map((project) => project.category).filter(Boolean))
    );
    return ["All", ...unique];
  }, [ordered]);

  const safeActiveCategory = categories.includes(activeCategory)
    ? activeCategory
    : "All";

  const filteredProjects = useMemo(
    () =>
      filterProjects(ordered, {
        category: safeActiveCategory,
        query: searchQuery,
        sort: sortOrder,
      }),
    [ordered, safeActiveCategory, searchQuery, sortOrder]
  );

  const displayedProjects = useMemo(
    () => filteredProjects.slice(0, visibleCount),
    [filteredProjects, visibleCount]
  );

  const hasActiveFilters =
    safeActiveCategory !== "All" || searchQuery.trim().length > 0 || sortOrder !== "newest";

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setVisibleCount(PAGE_SIZE);
    const nextParams = new URLSearchParams(searchParams);
    if (category === "All") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", category);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const resetFilters = () => {
    setActiveCategory("All");
    setSearchQuery("");
    setSortOrder("newest");
    setVisibleCount(PAGE_SIZE);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="work-page">
      <Seo
        title="Work — Big Day"
        description="Browse published films, campaign edits, and post-production projects by Big Day."
      />

      {/* ============================================================
          1. HERO — Editorial Cinema Header (Dark)
      ============================================================ */}
      <header className="work-hero" data-theme="dark">
        <div className="work-hero__inner">
          <motion.div
            className="work-hero__copy"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            <motion.p className="work-hero__eyebrow" variants={staggerItem}>
              <span aria-hidden="true" /> Selected archive
            </motion.p>
            <motion.h1 className="work-hero__title" variants={staggerItem}>
              Stories people <em>remember.</em>
            </motion.h1>
            <motion.p className="work-hero__text" variants={staggerItem}>
              Published video projects, campaign films, and short-form edits
              shaped around narrative clarity and pacing.
            </motion.p>

            <motion.div className="work-hero__actions" variants={staggerItem}>
              <a href="#work-archive" className="btn btn-primary">
                Browse Archive <ArrowRight size={15} aria-hidden="true" />
              </a>
              <Link to="/contact" className="btn btn-secondary">
                Start a Project
              </Link>
            </motion.div>
          </motion.div>

          <div className="work-hero__meta">
            <span className="mono">
              {status === "loading"
                ? "Loading archive…"
                : `${String(ordered.length).padStart(2, "0")} published ${
                    ordered.length === 1 ? "film" : "films"
                  }`}
            </span>
            {categories.length > 1 && (
              <div className="work-hero__quick-cats" aria-label="Quick category filters">
                {categories.slice(1).map((category) => (
                  <button
                    key={category}
                    type="button"
                    className={`work-hero__cat-pill ${
                      safeActiveCategory === category ? "is-active" : ""
                    }`}
                    onClick={() => {
                      handleCategoryChange(category);
                      document
                        .getElementById("work-archive")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ============================================================
          2. FEATURED SPOTLIGHT (Light)
      ============================================================ */}
      {status === "ready" && spotlightProject && (
        <section className="work-spotlight" data-theme="light" aria-label="Featured film">
          <div className="work-spotlight__grid">
            <PerspectiveStage>
              <Link
                to={`/work/${spotlightProject.id}`}
                className="work-spotlight__media"
                aria-label={`Watch ${spotlightProject.title || "featured film"}`}
              >
                <SmartVideo project={spotlightProject} className="work-spotlight__video" />
                <span className="work-spotlight__play" aria-hidden="true">
                  <Play size={18} fill="currentColor" />
                </span>
              </Link>
            </PerspectiveStage>

            <div className="work-spotlight__info">
              <span className="eyebrow">Featured film</span>
              <h2>{spotlightProject.title || "Featured film"}</h2>

              <div className="work-spotlight__specs mono">
                {spotlightProject.category && <span>{spotlightProject.category}</span>}
                {(spotlightProject.client || spotlightProject.clientName) && (
                  <span>{spotlightProject.client || spotlightProject.clientName}</span>
                )}
                {spotlightProject.year && <span>{spotlightProject.year}</span>}
                {formatDuration(spotlightProject.duration) && (
                  <span>{formatDuration(spotlightProject.duration)}</span>
                )}
              </div>

              {spotlightProject.description && (
                <p className="work-spotlight__desc">{spotlightProject.description}</p>
              )}

              <Link to={`/work/${spotlightProject.id}`} className="vf-link">
                Watch film &amp; details <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          3. ARCHIVE DISCOVERY (Light)
      ============================================================ */}
      <section
        id="work-archive"
        className="work-archive"
        data-theme="light"
        aria-labelledby="archive-heading"
      >
        <header className="work-archive__header">
          <div>
            <p className="eyebrow">Film Archive</p>
            <h2 id="archive-heading">
              Explore the <em>work.</em>
            </h2>
          </div>

          <span className="work-archive__count mono" aria-live="polite">
            {status === "loading"
              ? "—"
              : `${filteredProjects.length} ${
                  filteredProjects.length === 1 ? "project" : "projects"
                }`}
          </span>
        </header>

        <div className="work-controls">
          {categories.length > 1 && (
            <div className="work-filters" role="group" aria-label="Filter by category">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`work-filter-btn ${
                    safeActiveCategory === category ? "is-active" : ""
                  }`}
                  aria-pressed={safeActiveCategory === category}
                  onClick={() => handleCategoryChange(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          )}

          <div className="work-tools">
            <div className="work-search" role="search">
              <Search size={15} className="work-search__icon" aria-hidden="true" />
              <label htmlFor="work-search" className="work-sr-only">
                Search projects
              </label>
              <input
                id="work-search"
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search title, client, category or tag"
              />
            </div>

            <div className="work-sort">
              <label htmlFor="work-sort" className="mono">
                Sort
              </label>
              <select
                id="work-sort"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="featured">Featured first</option>
                <option value="title">Title A–Z</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="work-reset-btn"
                onClick={resetFilters}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        {status === "loading" && (
          <div className="work-grid" aria-label="Loading projects">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div className="work-card" key={slot}>
                <div className="work-card__media vf-skeleton" />
                <div className="work-card__body">
                  <div className="work-skeleton-line vf-skeleton" />
                  <div className="work-skeleton-line work-skeleton-line--short vf-skeleton" />
                </div>
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <div className="work-state-box" role="alert">
            <h3>Published work could not be loaded.</h3>
            <p>
              Please check your network connection and try refreshing the
              archive.
            </p>
            <button type="button" className="btn btn-primary" onClick={loadArchive}>
              Try Again
            </button>
          </div>
        )}

        {status === "ready" && filteredProjects.length === 0 && (
          <div className="work-state-box">
            <h3>
              {ordered.length === 0
                ? "No published films yet."
                : "No projects match your current filters."}
            </h3>
            <p>
              {ordered.length === 0
                ? "Videos marked active and visible on Work will appear here automatically."
                : "Try clearing the search query or selecting another category."}
            </p>
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Clear Filters
              </button>
            )}
          </div>
        )}

        {status === "ready" && displayedProjects.length > 0 && (
          <>
            <div className="work-grid">
              {displayedProjects.map((project, index) => (
                <WorkCard key={project.id} project={project} index={index} />
              ))}
            </div>

            {filteredProjects.length > displayedProjects.length && (
              <div className="work-load-more">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  Load more films ({filteredProjects.length - displayedProjects.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ============================================================
          4. CLOSING CTA (Dark)
      ============================================================ */}
      <section className="work-closing" data-theme="dark">
        <div className="work-closing__inner">
          <div>
            <p className="work-hero__eyebrow">
              <span aria-hidden="true" /> Collaborate
            </p>
            <h2>
              Ready to shape your
              <br />
              <em>next film?</em>
            </h2>
          </div>
          <Link to="/contact" className="vf-link">
            Start a project <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
