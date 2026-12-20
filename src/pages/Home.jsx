import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import {
  VIEWPORT_ONCE,
  heroContainer,
  heroItem,
  staggerContainer,
  staggerItem,
} from "../utils/motion.js";
import useSiteContent from "../hooks/useSiteContent.js";
import useMediaPlacements, {
  resolvePlacedVideo,
  resolveShowcaseVideos,
} from "../hooks/useMediaPlacements.js";
import SmartVideo from "../components/SmartVideo";
import Seo from "../components/Seo";
import AmbientDepthCanvas from "../components/motion/AmbientDepthCanvas";
import CinematicFrame from "../components/motion/CinematicFrame";
import SpatialShowcase from "../components/motion/SpatialShowcase";
import FilmStrip from "../components/motion/FilmStrip";
import "../styles/pages/homeExperience.css";

function ProjectPoster({ project, index }) {
  const durationLabel = formatDuration(project.duration);

  return (
    <motion.article
      className={`home-film home-film--${index + 1}`}
      variants={staggerItem}
    >
      <Link
        to={`/work/${project.id}`}
        className="home-film__link"
        aria-label={`View ${project.title || "film"}`}
      >
        <div className="home-film__image">
          {project.thumbnail ? (
            <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
          ) : (
            <div className="home-film__no-poster" aria-hidden="true" />
          )}
          <span className="home-film__play" aria-hidden="true">
            <Play size={16} fill="currentColor" />
          </span>
          <span className="home-film__index mono">
            {String(index + 1).padStart(2, "0")}
          </span>
          {durationLabel && (
            <span className="home-film__duration mono">{durationLabel}</span>
          )}
        </div>
        <div className="home-film__caption">
          <div>
            <h3>{project.title || "Untitled film"}</h3>
            {(project.category || project.client) && (
              <p>{[project.category, project.client].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          <ArrowUpRight size={18} aria-hidden="true" />
        </div>
      </Link>
    </motion.article>
  );
}

export default function Home() {
  const content = useSiteContent();
  const placements = useMediaPlacements();
  const [videos, setVideos] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    getVideos()
      .then((items) => {
        if (!active) return;
        setVideos(selectPublicVideos(items, "home"));
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Home project load failed:", error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const projects = useMemo(() => sortProjects(videos, "newest"), [videos]);
  const hero = useMemo(
    () => resolvePlacedVideo(projects, placements, "homeHero", "home"),
    [projects, placements]
  );
  const selected = useMemo(
    () => resolveShowcaseVideos(projects, placements, 4),
    [projects, placements]
  );
  const spatialProjects = useMemo(() => projects.slice(0, 7), [projects]);
  const reelProjects = useMemo(() => projects.slice(0, 11), [projects]);

  return (
    <div className="home-experience">
      <Seo
        title={content.seo.siteTitle}
        description={content.seo.defaultDescription}
      />

      {/* ============================================================
          1. FULL-BLEED CINEMATIC HERO
      ============================================================ */}
      <section className="cinema-hero" data-theme="dark">
        <div className="cinema-hero__backdrop" aria-hidden="true">
          {hero && status === "ready" ? (
            <SmartVideo project={hero} className="cinema-hero__video" threshold={0.05} />
          ) : (
            <div className="cinema-hero__fallback" />
          )}
          <div className="cinema-hero__scrim" />
          <div className="cinema-hero__spotlight" />
        </div>

        <AmbientDepthCanvas className="cinema-hero__canvas" />

        <div className="cinema-hero__content">
          <motion.div
            className="cinema-hero__copy"
            variants={heroContainer}
            initial="hidden"
            animate="show"
          >
            <motion.p className="experience-kicker" variants={heroItem}>
              <span aria-hidden="true" /> {content.home.kicker}
            </motion.p>

            <motion.h1 variants={heroItem}>
              {content.home.headlineLine1}
              <br />
              <em>{content.home.headlineEmphasis}</em> {content.home.headlineLine2}
            </motion.h1>

            <motion.p className="cinema-hero__lead" variants={heroItem}>
              {content.home.subheadline}
            </motion.p>

            <motion.div className="cinema-hero__actions" variants={heroItem}>
              <Link to="/work" className="btn btn-primary btn-lg">
                Explore Work <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {hero ? (
                <Link to={`/work/${hero.id}`} className="btn btn-secondary btn-lg">
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  Watch Featured Film
                </Link>
              ) : (
                <Link to="/contact" className="btn btn-secondary btn-lg">
                  Start a Project
                </Link>
              )}
            </motion.div>
          </motion.div>

          <div className="cinema-hero__footer">
            <div className="cinema-hero__now-playing">
              <span className="mono cinema-hero__label">
                {hero ? "Now featured" : "Film archive"}
              </span>
              {hero ? (
                <Link to={`/work/${hero.id}`} className="cinema-hero__film-link">
                  <strong>{hero.title || "Untitled film"}</strong>
                  {hero.category && <span>{hero.category}</span>}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <span className="cinema-hero__status">
                  {status === "loading"
                    ? "Loading published films…"
                    : status === "error"
                      ? "Archive temporarily unavailable"
                      : `${projects.length} films ready`}
                </span>
              )}
            </div>

            <a
              href="#spatial-reel"
              className="cinema-hero__scroll"
              aria-label="Scroll to featured films"
            >
              <span className="mono">
                {status === "ready" ? `${String(projects.length).padStart(2, "0")} films` : "Scroll"}
              </span>
              <ArrowDownRight size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* ============================================================
          2. 3D SPATIAL FILM SHOWCASE (Real Firestore Videos)
      ============================================================ */}
      {status === "ready" && spatialProjects.length > 0 && (
        <section id="spatial-reel" className="home-spatial" data-theme="dark">
          <div className="home-spatial__shell">
            <SpatialShowcase
              projects={spatialProjects}
              kicker="Interactive 3D showcase"
              heading="Explore the films in motion."
            />
          </div>
        </section>
      )}

      {/* ============================================================
          3. SELECTED WORK — LIGHT EDITORIAL GRID
      ============================================================ */}
      <section
        className="home-selected"
        data-theme="light"
        aria-labelledby="selected-heading"
      >
        <header className="home-selected__header">
          <div>
            <p className="experience-kicker experience-kicker--light">
              <span aria-hidden="true" /> Selected archive
            </p>
            <h2 id="selected-heading">
              {content.home.selectedTitle} <em>{content.home.selectedEmphasis}</em>
            </h2>
          </div>
          <Link className="vf-link" to="/work">
            View all {projects.length || ""} films <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </header>

        {status === "loading" && (
          <div className="home-film-grid" aria-label="Loading selected films">
            {[1, 2, 3, 4].map((slot) => (
              <div key={slot} className={`home-film home-film--${slot}`}>
                <div className="home-film__image vf-skeleton" />
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <p className="home-state" role="alert">
            The film archive is temporarily unavailable. Please try the{" "}
            <Link to="/work">Work page</Link> again shortly.
          </p>
        )}

        {status === "ready" && selected.length === 0 && (
          <div className="home-empty">
            <p className="home-state">
              There are no films published to this section yet.
            </p>
            <Link to="/work" className="vf-link">
              Browse the work archive <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        )}

        {selected.length > 0 && (
          <CinematicFrame>
            <motion.div
              className="home-film-grid"
              variants={staggerContainer}
              initial="hidden"
              whileInView="show"
              viewport={VIEWPORT_ONCE}
            >
              {selected.map((project, index) => (
                <ProjectPoster key={project.id} project={project} index={index} />
              ))}
            </motion.div>
          </CinematicFrame>
        )}
      </section>

      {/* ============================================================
          4. HORIZONTAL FILM-STRIP REEL
      ============================================================ */}
      {reelProjects.length > 1 && (
        <section className="home-reel" data-theme="dark" aria-label="Archive film strip">
          <div className="home-reel__head">
            <p className="experience-kicker">
              <span aria-hidden="true" /> Complete archive strip
            </p>
            <Link to="/work" className="vf-link">
              Open archive <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <FilmStrip projects={reelProjects} label="Scrollable film strip" />
        </section>
      )}

      {/* ============================================================
          5. SERVICES
      ============================================================ */}
      <section className="home-services" data-theme="dark">
        <div className="home-services__intro">
          <p className="experience-kicker">
            <span aria-hidden="true" /> Post-production disciplines
          </p>
          <h2>
            {content.home.servicesTitle}
            <br />
            <em>{content.home.servicesEmphasis}</em>
          </h2>
          <p>{content.home.servicesDescription}</p>
          <Link to="/services" className="vf-link">
            See services <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <motion.div
          className="home-services__list"
          variants={staggerContainer}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT_ONCE}
        >
          {content.services.map((service) => (
            <motion.div key={service.id} variants={staggerItem}>
              <Link to={`/services#${service.id}`} className="home-service-row">
                <span className="home-service-row__n mono">{service.number}</span>
                <div>
                  <h3>{service.name}</h3>
                  <p>{service.summary}</p>
                </div>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ============================================================
          6. PROCESS
      ============================================================ */}
      <section className="home-approach" data-theme="light">
        <p className="experience-kicker experience-kicker--light">
          <span aria-hidden="true" /> A considered process
        </p>
        <div className="home-approach__body">
          <h2>
            {content.home.approachTitle}
            <br />
            <em>{content.home.approachEmphasis}</em>
          </h2>
          <div>
            <p>{content.home.approachDescription}</p>
            <Link to="/about" className="vf-link">
              How we think <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="home-approach__steps mono">
          <span>01 / Brief</span>
          <span>02 / Shape</span>
          <span>03 / Refine</span>
          <span>04 / Finish</span>
        </div>
      </section>

      {/* ============================================================
          7. CLOSING CTA
      ============================================================ */}
      <section className="home-closing" data-theme="dark">
        <div className="home-closing__glow" aria-hidden="true" />
        <div className="home-closing__inner">
          <div>
            <p className="experience-kicker">
              <span aria-hidden="true" /> {content.home.closingKicker}
            </p>
            <h2>
              {content.home.closingTitle}
              <br />
              <em>{content.home.closingEmphasis}</em>
            </h2>
          </div>
          <Link to="/contact" className="btn btn-primary btn-lg">
            Start a conversation <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
