import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, RotateCcw, Search } from "lucide-react";

import SmartVideo from "../components/SmartVideo";
import PageHero from "../components/PageHero";
import { getAspectCss, getOrientation } from "../utils/orientation.js";
import Seo from "../components/Seo";
import SpatialShowcase from "../components/motion/SpatialShowcase";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { filterProjects, formatDuration, sortProjects } from "../utils/media.js";

import "../styles/pages/work.css";

const PAGE_SIZE = 12;

function WorkCard({ project, index }) {
  const number = String(index + 1).padStart(2, "0");
  const durationLabel = formatDuration(project.duration);

  return (
    <article className="work-card" data-orientation={getOrientation(project)}>
      <Link
        to={`/work/${project.id}`}
        className="work-card__link"
        aria-label={`Watch ${project.title || `Project ${number}`}`}
      >
        <div className="work-card__media" style={{ aspectRatio: getAspectCss(project) }}>
          <SmartVideo project={project} posterOnly className="work-card__poster" />

          <span className="work-card__index mono">{number}</span>
          {durationLabel && (
            <span className="work-card__duration mono">{durationLabel}</span>
          )}

        </div>

        <div className="work-card__body">
          <div className="work-card__title-row">
            <h3 className="work-card__title">
              {project.title || `Untitled Film ${number}`}
            </h3>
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
  const [format, setFormat] = useState(searchParams.get("format") || "all");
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
    if (paramCat) setActiveCategory(paramCat);
  }, [searchParams]);

  const ordered = useMemo(() => sortProjects(videos, "newest"), [videos]);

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
        format,
      }),
    [ordered, safeActiveCategory, searchQuery, sortOrder, format]
  );

  // Offer the format filter only when the archive actually contains both shapes.
  const hasBothFormats = useMemo(() => {
    const shapes = new Set(ordered.map((project) => (getOrientation(project) === "landscape" ? "landscape" : "vertical")));
    return shapes.size > 1;
  }, [ordered]);

  const heroFilm = useMemo(
    () => ordered.find((p) => p.thumbnail && getOrientation(p) === "landscape") || ordered[0] || null,
    [ordered]
  );

  // Widescreen films and vertical/square films sit in their own grids so each card keeps its true shape.
  const groups = useMemo(() => {
    const wide = [];
    const tall = [];
    filteredProjects.slice(0, visibleCount).forEach((project) => {
      (getOrientation(project) === "landscape" ? wide : tall).push(project);
    });
    return [
      { key: "landscape", label: "Widescreen", items: wide },
      { key: "portrait", label: "Vertical", items: tall },
    ].filter((group) => group.items.length > 0);
  }, [filteredProjects, visibleCount]);

  const hasActiveFilters =
    safeActiveCategory !== "All" ||
    searchQuery.trim().length > 0 ||
    format !== "all" ||
    sortOrder !== "newest";

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setVisibleCount(PAGE_SIZE);
    const nextParams = new URLSearchParams(searchParams);
    if (category === "All") nextParams.delete("category");
    else nextParams.set("category", category);
    setSearchParams(nextParams, { replace: true });
  };

  const handleFormatChange = (next) => {
    setFormat(next);
    setVisibleCount(PAGE_SIZE);
    const nextParams = new URLSearchParams(searchParams);
    if (next === "all") nextParams.delete("format");
    else nextParams.set("format", next);
    setSearchParams(nextParams, { replace: true });
  };

  const resetFilters = () => {
    setFormat("all");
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
          1. HERO + 3D SPATIAL DECK (Dark)
      ============================================================ */}
      <PageHero
        theme="dark"
        kicker="Selected archive"
        title={
          <>
            Stories people <em>remember.</em>
          </>
        }
        lead="Published video projects, campaign films, and short-form edits shaped around narrative clarity and pacing."
        film={heroFilm}
        status={status}
        filmLabel="Latest film"
      >
        <a href="#work-archive" className="btn btn-primary">
          Browse All {ordered.length > 0 ? `${ordered.length} Films` : "Films"}{" "}
          <ArrowRight size={15} aria-hidden="true" />
        </a>
        <Link to="/contact" className="btn btn-secondary">
          Start a Project
        </Link>
      </PageHero>

      {status === "ready" && ordered.length > 1 && (
        <section className="work-deck" data-theme="dark" aria-label="Interactive film deck">
          <SpatialShowcase
            projects={ordered.slice(0, 8)}
            kicker="Interactive deck"
            heading="Preview the archive in 3D."
          />
        </section>
      )}

      {/* ============================================================
          2. ARCHIVE DISCOVERY GRID (Light)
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

          {hasBothFormats && (
            <div className="work-filters work-filters--format" role="group" aria-label="Filter by format">
              {[
                ["all", "All formats"],
                ["landscape", "Widescreen"],
                ["portrait", "Vertical"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`work-filter-btn ${format === value ? "is-active" : ""}`}
                  aria-pressed={format === value}
                  onClick={() => handleFormatChange(value)}
                >
                  {label}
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
                ? "Active videos in the archive will appear here automatically."
                : "Try clearing the search query or selecting another category."}
            </p>
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Clear Filters
              </button>
            )}
          </div>
        )}

        {status === "ready" && groups.length > 0 && (
          <>
            {groups.map((group) => (
              <div className="work-group" key={group.key}>
                {groups.length > 1 && (
                  <h3 className="work-group__label mono">
                    {group.label} <span>{String(group.items.length).padStart(2, "0")}</span>
                  </h3>
                )}
                <div className={`work-grid work-grid--${group.key}`}>
                  {group.items.map((project) => (
                    <WorkCard key={project.id} project={project} index={filteredProjects.indexOf(project)} />
                  ))}
                </div>
              </div>
            ))}

            {filteredProjects.length > visibleCount && (
              <div className="work-load-more">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  Load more films ({filteredProjects.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ============================================================
          3. CLOSING CTA (Dark)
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
          <Link to="/contact" className="btn btn-primary btn-lg">
            Start a project <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
