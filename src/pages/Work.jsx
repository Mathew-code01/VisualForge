// src/pages/Work.jsx

// src/pages/Work.jsx

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";

import SmartVideo from "../components/SmartVideo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";

import aflluxeLogo from "../assets/trusted/AFLLUXE-04.png";
import coloredBlackLogo from "../assets/trusted/Colored black.png";
import expetHubLogo from "../assets/trusted/Expet hub-05.png";
import newkrooLogo from "../assets/trusted/newkroo-logo-BBgxBlWa.png";
import ziboraLogo from "../assets/trusted/Zibora LOGO-02.png";
import zidexLogo from "../assets/trusted/zidex-logo-master.png";

import "../styles/pages/work.css";

const EASE = [0.16, 1, 0.3, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 36 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const staggerItem = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};

const TRUSTED_LOGOS = [
  { name: "AFL Luxe", src: aflluxeLogo },
  { name: "Colored Black", src: coloredBlackLogo },
  { name: "ExPet Hub", src: expetHubLogo },
  { name: "Newkroo", src: newkrooLogo },
  { name: "Zibora", src: ziboraLogo },
  { name: "Zidex", src: zidexLogo },
];

const EDIT_STAGES = ["Selects", "Story", "Picture", "Finish"];
const PROCESS_STAGES = ["Brief", "Select", "Edit", "Finish"];

const MASONRY_SPANS = ["normal", "tall", "wide", "normal", "tall", "wide"];

function sortNewestFirst(items) {
  return [...items].sort((a, b) => {
    const aTime = a?.createdAt?.seconds ?? Number(a?.year ?? 0);
    const bTime = b?.createdAt?.seconds ?? Number(b?.year ?? 0);
    return bTime - aTime;
  });
}

function formatDuration(duration) {
  const seconds = Number(duration);
  if (!Number.isFinite(seconds) || seconds < 0) return duration || "";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function ProjectCard({ project, index, variant = "grid" }) {
  const number = String(index + 1).padStart(2, "0");

  return (
    <motion.div
      className={`work-card work-card--${variant}`}
      variants={staggerItem}
    >
      <Link to={`/work/${project.id}`} className="work-card__link" aria-label={project.title || "View project"}>
        <div className="work-card__media">
          <SmartVideo project={project} className="work-card__video" />
          <div className="work-card__overlay" />

          <div className="work-card__top">
            <span className="work-card__category">{project.category || "Selected Work"}</span>
            {project.resolution && <span className="work-card__meta mono">{project.resolution}</span>}
          </div>

          <span className="work-card__play" aria-hidden="true">
            <Play size={16} strokeWidth={0} fill="currentColor" />
          </span>

          <div className="work-card__bottom">
            <div className="work-card__info">
              <h3 className="work-card__title">{project.title || `Project ${number}`}</h3>

              <div className="work-card__details mono">
                {project.client && <span>{project.client}</span>}
                {project.duration != null && project.duration !== "" && <span>{formatDuration(project.duration)}</span>}
              </div>
            </div>

            <span className="work-card__arrow" aria-hidden="true">
              <ArrowUpRight size={16} strokeWidth={1.8} />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Work() {
  const shouldReduceMotion = useReducedMotion();

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await getVideos();
        if (!controller.signal.aborted) {
          setVideos(selectPublicVideos(result, "work"));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Work video load failed:", error);
          setVideos([]);
          setLoadError(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, []);

  const ordered = useMemo(() => sortNewestFirst(videos), [videos]);

  const heroProject = ordered[0] || null;
  const ctaProject = ordered[1] || ordered[0] || null;
  const featuredProjects = ordered.slice(0, 6);
  const highlightProject = ordered[6] || null;
  const editShowcaseProject = ordered[7] || null;

  /* Categories derived from real fetched data, so every filter chip
     shown is guaranteed to actually return results. */
  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(ordered.map((p) => p.category).filter(Boolean))
    );
    return ["All", ...unique];
  }, [ordered]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    const matching = ordered.filter((project) => {
      const matchesCategory = activeCategory === "All" || project.category === activeCategory;
      const searchable = [project.title, project.client, project.clientName, project.category, project.description]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesCategory && (!query || searchable.includes(query));
    });
    return sortOrder === "oldest" ? matching.reverse() : matching;
  }, [ordered, activeCategory, searchQuery, sortOrder]);

  const viewport = { once: true, margin: "-100px" };
  const motionProps = shouldReduceMotion
    ? {}
    : { initial: "hidden", whileInView: "show", viewport };

  return (
    <main className="work-page">
      {/* ============================================================
          1 â€” HERO (dark, video)
      ============================================================ */}

      <section className="work-hero theme-dark" data-theme="dark">
        {!loading && (
          <div className="work-hero__media">
            <SmartVideo project={heroProject} className="work-hero__video" />
            <div className="work-hero__overlay" />
          </div>
        )}

        <div className="work-hero__glow" aria-hidden="true" />

        <div className="container work-hero__inner">
          <motion.div
            variants={stagger}
            initial={shouldReduceMotion ? false : "hidden"}
            animate={shouldReduceMotion ? undefined : "show"}
          >
            <motion.span className="eyebrow" variants={staggerItem}>
              Work
            </motion.span>

            <motion.h1 className="work-hero__title" variants={staggerItem}>
              Stories people <span className="gradient-text">remember.</span>
            </motion.h1>

            <motion.p className="work-hero__text" variants={staggerItem}>
              A selection of published video projects, from campaign edits to considered post-production.
            </motion.p>

            <motion.div className="work-hero__actions" variants={staggerItem}>
              <a href="#featured-work" className="btn btn-primary btn-lg">
                Explore Projects
                <ArrowRight size={16} strokeWidth={2} />
              </a>

              <Link to="/contact" className="btn btn-secondary btn-lg">
                Start a Project
              </Link>
            </motion.div>

            {categories.length > 1 && <motion.div className="work-hero__tags" variants={stagger} aria-label="Project categories">
              {categories.slice(1, 7).map((category) => (
                <motion.button
                  type="button"
                  className="work-hero__tag"
                  key={category}
                  variants={staggerItem}
                  onClick={() => {
                    setActiveCategory(category);
                    document.getElementById("work-archive")?.scrollIntoView({ behavior: shouldReduceMotion ? "instant" : "smooth" });
                  }}
                >
                  {category}
                </motion.button>
              ))}
            </motion.div>}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          2 â€” FEATURED WORK (light, masonry)
      ============================================================ */}

      <section id="featured-work" className="section work-featured theme-light" data-theme="light">
        <div className="container">
          <motion.div className="work-featured__head" variants={fadeUp} {...motionProps}>
            <span className="eyebrow">Featured Work</span>
            <span className="work-featured__count mono">
              {loading ? "â€”" : `${featuredProjects.length} Selected Projects`}
            </span>
          </motion.div>

          <motion.div className="work-featured__grid" variants={stagger} {...motionProps}>
            {loading ? (
              <div className="work-empty">Loading projectsâ€¦</div>
            ) : loadError ? (
              <div className="work-empty" role="alert">Projects could not be loaded. Please try again later.</div>
            ) : featuredProjects.length ? (
              featuredProjects.map((project, index) => (
                <div
                  key={project.id}
                  className={`work-featured__cell work-featured__cell--${MASONRY_SPANS[index % MASONRY_SPANS.length]}`}
                >
                  <ProjectCard project={project} index={index} variant="featured" />
                </div>
              ))
            ) : (
              <div className="work-empty">No projects are currently featured.</div>
            )}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          3 â€” FILTER + PORTFOLIO GRID (dark)
      ============================================================ */}

      <section className="section work-grid-section theme-dark" data-theme="dark">
        <div className="container">
          <motion.div className="work-grid__head" variants={fadeUp} {...motionProps}>
            <span className="eyebrow">Portfolio</span>
            <span className="work-grid__count mono">
              {loading ? "â€”" : `${filteredProjects.length} Projects`}
            </span>
          </motion.div>

          {categories.length > 1 && (
            <motion.div className="work-filter" variants={stagger} {...motionProps}>
              {categories.map((category) => (
                <motion.button
                  type="button"
                  key={category}
                  className={[
                    "work-filter__chip",
                    activeCategory === category ? "is-active" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={activeCategory === category}
                  variants={staggerItem}
                >
                  {category}
                </motion.button>
              ))}
            </motion.div>
          )}

          <div className="work-tools" role="search">
            <label className="work-tools__search-label" htmlFor="work-search">Find a project</label>
            <input id="work-search" className="work-tools__search" type="search"
              value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search title, client or category" />
            <label className="work-tools__sort-label" htmlFor="work-sort">Sort</label>
            <select id="work-sort" className="work-tools__sort" value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          <motion.div className="work-grid" variants={stagger} {...motionProps}>
            {loading ? (
              <div className="work-empty">Loading projectsâ€¦</div>
            ) : loadError ? (
              <div className="work-empty" role="alert">Projects could not be loaded. Please try again later.</div>
            ) : filteredProjects.length ? (
              filteredProjects.map((project, index) => (
                <ProjectCard key={project.id} project={project} index={index} variant="grid" />
              ))
            ) : (
              <div className="work-empty">{searchQuery ? "No projects match that search." : "No projects in this category yet."}</div>
            )}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          4 â€” SELECTED PROJECT HIGHLIGHT (light)
      ============================================================ */}

      {highlightProject && (
        <section className="work-highlight theme-light" data-theme="light">
          <div className="work-highlight__media">
            <SmartVideo project={highlightProject} className="work-highlight__video" />
            <div className="work-highlight__overlay" />
          </div>

          <div className="container work-highlight__inner">
            <motion.div variants={stagger} {...motionProps}>
              <motion.span className="eyebrow work-highlight__eyebrow" variants={staggerItem}>
                Selected Project
              </motion.span>

              <motion.h2 className="work-highlight__title" variants={staggerItem}>
                {highlightProject.title || "Selected Work"}
              </motion.h2>

              {highlightProject.description && (
                <motion.p className="work-highlight__text" variants={staggerItem}>
                  {highlightProject.description}
                </motion.p>
              )}

              <motion.div className="work-highlight__actions" variants={staggerItem}>
                {highlightProject.url && <a href={highlightProject.url} target="_blank" rel="noreferrer" className="btn btn-primary">
                  Watch Film <Play size={14} strokeWidth={0} fill="currentColor" />
                </a>}

                <Link to={`/work/${highlightProject.id}`} className="btn btn-secondary">
                  View Project
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>
      )}

      {/* ============================================================
          5 â€” BEHIND THE EDIT (dark)
      ============================================================ */}

      <section className="section work-edit theme-dark" data-theme="dark">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Behind The Edit
          </motion.span>

          <motion.div className="work-edit__timeline" variants={stagger} {...motionProps}>
            <span className="work-edit__line" aria-hidden="true" />

            {EDIT_STAGES.map((stage, index) => (
              <motion.div className="work-edit__stage" key={stage} variants={staggerItem}>
                <span className="work-edit__dot" aria-hidden="true" />
                <span className="work-edit__number mono">0{index + 1}</span>
                <span className="work-edit__label">{stage}</span>
              </motion.div>
            ))}
          </motion.div>

          {editShowcaseProject && (
            <motion.div className="work-edit__media" variants={fadeUp} {...motionProps}>
              <SmartVideo project={editShowcaseProject} className="work-media" />
            </motion.div>
          )}
        </div>
      </section>

      {/* ============================================================
          6 â€” CLIENT RESULTS (light)
      ============================================================ */}

      {/* ============================================================
          7 â€” LOGO WALL (dark)
      ============================================================ */}

      <section className="work-logos theme-dark" data-theme="dark">
        <div className="container">
          <motion.span className="eyebrow work-logos__label" variants={fadeUp} {...motionProps}>
            Worked With
          </motion.span>
        </div>

        <div className="work-logos__marquee">
          <div className="work-logos__track">
            {[...TRUSTED_LOGOS, ...TRUSTED_LOGOS].map((logo, index) => (
              <div className="work-logos__item" key={`${logo.name}-${index}`}>
                <img src={logo.src} alt={logo.name} className="work-logos__logo" loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================
          8 â€” PROCESS STRIP (light)
      ============================================================ */}

      <section className="work-process theme-light" data-theme="light">
        <div className="container">
          <motion.div className="work-process__row" variants={stagger} {...motionProps}>
            {PROCESS_STAGES.map((stage, index) => (
              <motion.div className="work-process__stage" key={stage} variants={staggerItem}>
                <span>{stage}</span>
                {index < PROCESS_STAGES.length - 1 && (
                  <ArrowRight size={16} strokeWidth={1.8} className="work-process__arrow" aria-hidden="true" />
                )}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          9 â€” FINAL CTA (dark, video)
      ============================================================ */}

      <section className="work-cta theme-dark" data-theme="dark">
        {!loading && (
          <div className="work-cta__media">
            <SmartVideo project={ctaProject} className="work-cta__video" />
            <div className="work-cta__overlay" />
          </div>
        )}

        <motion.div className="container work-cta__inner" variants={stagger} {...motionProps}>
          <motion.h2 className="work-cta__title" variants={staggerItem}>
            Ready to create something memorable?
          </motion.h2>

          <motion.div variants={staggerItem}>
            <Link to="/contact" className="btn btn-primary btn-lg">
              Start a Project
              <ArrowRight size={16} strokeWidth={2} />
            </Link>
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}
