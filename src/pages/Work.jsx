import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  RotateCcw,
  Search,
} from "lucide-react";

import SmartVideo from "../components/SmartVideo";
import PageHero from "../components/PageHero";
import { getAspectCss, getOrientation } from "../utils/orientation.js";
import Seo from "../components/Seo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import {
  filterProjects,
  formatDuration,
  sortProjects,
} from "../utils/media.js";

import "../styles/pages/work.css";

const PAGE_SIZE = 12;
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];

/* ==========================================================================
   Micro-interactions
   ========================================================================== */

/* Words rise out of a mask one after another when they enter the viewport. */
function Words({ text, delay = 0 }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");

  return words.map((word, i) => (
    <Fragment key={`${word}-${i}`}>
      <span className="wk-word">
        <motion.span
          className="wk-word__inner"
          initial={reduce ? false : { y: "110%" }}
          whileInView={{ y: "0%" }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{
            duration: 1,
            ease: EASE_OUT_EXPO,
            delay: delay + i * 0.07,
          }}
        >
          {word}
        </motion.span>
      </span>
      {i < words.length - 1 && " "}
    </Fragment>
  ));
}

/* Gently pulls its child toward the cursor (mouse only). */
function Magnetic({ children, strength = 0.3 }) {
  const ref = useRef(null);

  const handlePointerMove = (event) => {
    const node = ref.current;
    if (!node || event.pointerType !== "mouse") return;
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - (rect.left + rect.width / 2)) * strength;
    const y = (event.clientY - (rect.top + rect.height / 2)) * strength;
    node.style.setProperty("--mx", `${x.toFixed(2)}px`);
    node.style.setProperty("--my", `${y.toFixed(2)}px`);
  };

  const handlePointerLeave = () => {
    ref.current?.style.setProperty("--mx", "0px");
    ref.current?.style.setProperty("--my", "0px");
  };

  return (
    <span
      ref={ref}
      className="wk-magnet"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </span>
  );
}

/* Label that rolls up to a second copy on hover. The copy is hidden from screen readers. */
function Roll({ children }) {
  return (
    <span className="wk-roll">
      <span className="wk-roll__track">
        <span className="wk-roll__item">{children}</span>
        <span className="wk-roll__item" aria-hidden="true">
          {children}
        </span>
      </span>
    </span>
  );
}

function FilterButton({ active, pillId, onClick, children }) {
  return (
    <button
      type="button"
      className={`work-filter-btn ${active ? "is-active" : ""}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {active && (
        <motion.span
          layoutId={pillId}
          className="work-filter-btn__pill"
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        />
      )}
      <span className="work-filter-btn__label">
        <Roll>{children}</Roll>
      </span>
    </button>
  );
}

/* ==========================================================================
   Project card
   ========================================================================== */

const cardVariants = {
  hidden: { opacity: 0, y: 56, filter: "blur(10px)" },
  show: (order) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.9,
      ease: EASE_OUT_EXPO,
      delay: (order % 6) * 0.07,
    },
  }),
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.25 } },
};

function WorkCard({ project, index, order, reduce }) {
  const cardRef = useRef(null);
  const number = String(index + 1).padStart(2, "0");
  const durationLabel = formatDuration(project.duration);
  const title = project.title || `Untitled Film ${number}`;

  /* Cursor-driven spotlight and subtle 3D tilt (mouse only). */
  const handlePointerMove = (event) => {
    const node = cardRef.current;
    if (!node || event.pointerType !== "mouse") return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    node.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
    node.style.setProperty("--sy", `${(py * 100).toFixed(1)}%`);
    node.style.setProperty("--ry", `${((px - 0.5) * 7).toFixed(2)}deg`);
    node.style.setProperty("--rx", `${((0.5 - py) * 5).toFixed(2)}deg`);
  };

  const handlePointerLeave = () => {
    const node = cardRef.current;
    if (!node) return;
    node.style.setProperty("--rx", "0deg");
    node.style.setProperty("--ry", "0deg");
  };

  return (
    <motion.article
      ref={cardRef}
      className="work-card"
      data-orientation={getOrientation(project)}
      variants={cardVariants}
      custom={order}
      initial={reduce ? "show" : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.12 }}
      exit="exit"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <Link
        to={`/work/${project.id}`}
        className="work-card__link"
        aria-label={`Watch ${title}`}
      >
        <div
          className="work-card__media"
          style={{ aspectRatio: getAspectCss(project) }}
        >
          <SmartVideo
            project={project}
            posterOnly
            className="work-card__poster"
          />

          <span className="work-card__sheen" aria-hidden="true" />
          <span className="work-card__spot" aria-hidden="true" />

          <span className="work-card__index mono">{number}</span>
          {durationLabel && (
            <span className="work-card__duration mono">{durationLabel}</span>
          )}

          <span className="work-card__play" aria-hidden="true">
            <Play size={15} fill="currentColor" />
          </span>
        </div>

        <div className="work-card__body">
          <div className="work-card__title-row">
            <h3 className="work-card__title">
              <span className="work-card__title-text">{title}</span>
            </h3>
            <ArrowUpRight
              size={17}
              className="work-card__arrow"
              aria-hidden="true"
            />
          </div>

          <div className="work-card__meta">
            {project.category && <span>{project.category}</span>}
            {(project.client || project.clientName) && (
              <span>{project.client || project.clientName}</span>
            )}
            {project.resolution && (
              <span className="mono">{project.resolution}</span>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

/* ==========================================================================
   Page
   ========================================================================== */

export default function Work() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "All";
  const reduce = useReducedMotion();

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
      new Set(ordered.map((project) => project.category).filter(Boolean)),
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
    [ordered, safeActiveCategory, searchQuery, sortOrder, format],
  );

  const availableFormats = useMemo(
    () => new Set(ordered.map((project) => getOrientation(project))),
    [ordered],
  );

  const heroFilm = useMemo(
    () =>
      ordered.find((p) => p.thumbnail && getOrientation(p) === "landscape") ||
      ordered[0] ||
      null,
    [ordered],
  );

  // Keep each format in its own archive rhythm without changing the source ratio.
  const groups = useMemo(() => {
    const byOrientation = {
      landscape: [],
      portrait: [],
      square: [],
    };
    filteredProjects.slice(0, visibleCount).forEach((project) => {
      byOrientation[getOrientation(project)].push(project);
    });
    return [
      { key: "landscape", label: "Widescreen", items: byOrientation.landscape },
      { key: "portrait", label: "Vertical", items: byOrientation.portrait },
      { key: "square", label: "Square", items: byOrientation.square },
    ].filter((group) => group.items.length > 0);
  }, [filteredProjects, visibleCount]);

  const hasActiveFilters =
    safeActiveCategory !== "All" ||
    searchQuery.trim().length > 0 ||
    format !== "all" ||
    sortOrder !== "newest";

  const countLabel =
    status === "loading"
      ? "—"
      : `${filteredProjects.length} ${filteredProjects.length === 1 ? "project" : "projects"}`;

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
          1. FEATURED FILM
      ============================================================ */}
      <PageHero
        theme="light"
        kicker="Selected archive"
        title={
          <>
            <Words text="Stories people" />{" "}
            <em className="wk-hero-em">remember.</em>
          </>
        }
        lead="Published video projects, campaign films, and short-form edits shaped around narrative clarity and pacing."
        film={heroFilm}
        status={status}
        filmLabel="Latest film"
      >
        <Magnetic>
          <a href="#work-archive" className="btn btn-primary">
            <Roll>{`Browse All ${ordered.length > 0 ? `${ordered.length} Films` : "Films"}`}</Roll>
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </Magnetic>
        <Magnetic>
          <Link to="/contact" className="btn btn-secondary">
            <Roll>Start a Project</Roll>
          </Link>
        </Magnetic>
      </PageHero>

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
              <Words text="Explore the" />{" "}
              <em>
                <Words text="work." delay={0.2} />
              </em>
            </h2>
          </div>

          <span className="work-archive__count mono" aria-live="polite">
            <motion.span
              key={countLabel}
              className="work-archive__count-value"
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            >
              {countLabel}
            </motion.span>
          </span>
        </header>

        <div className="work-controls">
          {categories.length > 1 && (
            <div
              className="work-filters"
              role="group"
              aria-label="Filter by category"
            >
              {categories.map((category) => (
                <FilterButton
                  key={category}
                  pillId="wk-cat-pill"
                  active={safeActiveCategory === category}
                  onClick={() => handleCategoryChange(category)}
                >
                  {category}
                </FilterButton>
              ))}
            </div>
          )}

          {availableFormats.size > 1 && (
            <div
              className="work-filters work-filters--format"
              role="group"
              aria-label="Filter by format"
            >
              {[
                ["all", "All formats"],
                ...[
                  ["landscape", "Widescreen"],
                  ["portrait", "Vertical"],
                  ["square", "Square"],
                ].filter(([value]) => availableFormats.has(value)),
              ].map(([value, label]) => (
                <FilterButton
                  key={value}
                  pillId="wk-fmt-pill"
                  active={format === value}
                  onClick={() => handleFormatChange(value)}
                >
                  {label}
                </FilterButton>
              ))}
            </div>
          )}

          <div className="work-tools">
            <div className="work-search" role="search">
              <Search
                size={15}
                className="work-search__icon"
                aria-hidden="true"
              />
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
                <Roll>Reset</Roll>
              </button>
            )}
          </div>
        </div>

        {status === "loading" && (
          <div
            className="work-grid work-grid--skeleton"
            aria-label="Loading projects"
          >
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div className="work-card" key={slot} style={{ "--n": slot - 1 }}>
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
            <Magnetic>
              <button
                type="button"
                className="btn btn-primary"
                onClick={loadArchive}
              >
                <Roll>Try Again</Roll>
              </button>
            </Magnetic>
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
              <Magnetic>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={resetFilters}
                >
                  <Roll>Clear Filters</Roll>
                </button>
              </Magnetic>
            )}
          </div>
        )}

        {status === "ready" && groups.length > 0 && (
          <>
            {groups.map((group) => (
              <div className="work-group" key={group.key}>
                {groups.length > 1 && (
                  <h3 className="work-group__label mono">
                    {group.label}{" "}
                    <span>{String(group.items.length).padStart(2, "0")}</span>
                  </h3>
                )}
                <div className={`work-grid work-grid--${group.key}`}>
                  <AnimatePresence>
                    {group.items.map((project, order) => (
                      <WorkCard
                        key={project.id}
                        project={project}
                        index={filteredProjects.indexOf(project)}
                        order={order}
                        reduce={reduce}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            ))}

            {filteredProjects.length > visibleCount && (
              <div className="work-load-more">
                <Magnetic>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    <Roll>{`Load more films (${filteredProjects.length - visibleCount} remaining)`}</Roll>
                  </button>
                </Magnetic>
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
            <p className="work-closing__eyebrow">
              <span aria-hidden="true" /> Collaborate
            </p>
            <h2>
              <Words text="Ready to shape your" />
              <br />
              <em>
                <Words text="next film?" delay={0.25} />
              </em>
            </h2>
          </div>

          <div className="work-closing__cta">
            <Magnetic>
              <Link to="/contact" className="btn btn-primary btn-lg">
                <Roll>Start a project</Roll>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>
    </div>
  );
}
