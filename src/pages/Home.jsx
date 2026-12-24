import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import {
  VIEWPORT_ONCE,
  fadeUp,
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
import CinematicFrame from "../components/motion/CinematicFrame";
import SpatialShowcase from "../components/motion/SpatialShowcase";
import LayerScene from "../components/home/LayerScene";
import ProcessTimeline from "../components/home/ProcessTimeline";
import ClosingFan from "../components/home/ClosingFan";
import { getAspectCss, getOrientation } from "../utils/orientation";
import "../styles/pages/home-cinema.css";
import "../styles/pages/homeExperience.css";
import "../styles/pages/reelHero.css";

function ProjectPoster({ project, index }) {
  const orientation = getOrientation(project);
  const durationLabel = formatDuration(project.duration);

  return (
    <motion.article
      className={`home-film home-film--${index + 1}`}
      data-orientation={orientation}
      variants={staggerItem}
    >
      <Link
        to={`/work/${project.id}`}
        className="home-film__link"
        aria-label={`View ${project.title || "film"}`}
      >
        <div className="home-film__image" style={{ aspectRatio: getAspectCss(project) }}>
          {project.thumbnail ? (
            <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
          ) : (
            <div className="home-film__no-poster" aria-hidden="true" />
          )}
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
  // The full-bleed opening uses a real widescreen film only. Portrait work is never cropped into a landscape backdrop.
  const cinematicHero = useMemo(() => {
    const candidates = [hero, ...projects].filter(Boolean);
    return candidates.find((project) => getOrientation(project) === "landscape" && project.thumbnail) || null;
  }, [hero, projects]);
  const spatialProjects = useMemo(() => projects.slice(0, 7), [projects]);

  // The layers scene needs a widescreen frame as its base; prefer one, fall back to anything with a poster.
  const basePoster = useMemo(() => {
    const pool = [...selected, ...(hero ? [hero] : []), ...projects].filter((p) => p?.thumbnail);
    return pool.find((p) => getOrientation(p) === "landscape") || pool[0] || null;
  }, [selected, hero, projects]);

  return (
    <div className="home-experience">
      <Seo
        title={content.seo.siteTitle}
        description={content.seo.defaultDescription}
      />

      {/* ============================================================
          1. FULL-BLEED SCREENING ROOM — REAL LANDSCAPE FOOTAGE
      ============================================================ */}
      <section className="reel-hero" data-theme="dark" aria-labelledby="reel-hero-title">
        <div className="reel-hero__backdrop" aria-hidden="true">
          {cinematicHero ? (
            <SmartVideo
              project={cinematicHero}
              className="reel-hero__video"
              threshold={0.02}
              rootMargin="0px"
            />
          ) : (
            <div className="reel-hero__fallback" />
          )}
        </div>
        <div className="reel-hero__scrim" aria-hidden="true" />
        <div className="reel-hero__grain" aria-hidden="true" />

        <div className="reel-hero__topline">
          <span className="mono">BIG DAY / MOVING IMAGE</span>
          <span className="mono">
            {status === "ready" ? `${String(projects.length).padStart(2, "0")} FILMS IN THE REEL` : "A CURATED REEL"}
          </span>
        </div>

        <div className="reel-hero__content">
          <motion.div
            className="reel-hero__copy"
            initial={{ opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.18, 0.82, 0.22, 1] }}
          >
            <p className="experience-kicker">
              <span aria-hidden="true" /> {content.home.kicker}
            </p>
            <h1 id="reel-hero-title">
              {content.home.headlineLine1}{" "}
              <em>{content.home.headlineEmphasis}</em> {content.home.headlineLine2}
            </h1>
            <p className="reel-hero__lead">{content.home.subheadline}</p>
            <div className="reel-hero__actions">
              <Link to="/work" className="btn btn-primary btn-lg">
                Enter the film archive <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="reel-hero__text-link">
                Have a film in mind? <span>Let’s talk</span> <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </motion.div>

          {cinematicHero && (
            <motion.aside
              className="reel-hero__now"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25, ease: [0.18, 0.82, 0.22, 1] }}
              aria-label="Now screening"
            >
              <span className="reel-hero__now-label mono">NOW SCREENING / 001</span>
              <strong>{cinematicHero.title || "Featured film"}</strong>
              <span>{[cinematicHero.client || cinematicHero.clientName, cinematicHero.category, formatDuration(cinematicHero.duration)].filter(Boolean).join(" · ")}</span>
              <Link to={`/work/${cinematicHero.id}`}>
                Watch the film <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </motion.aside>
          )}
        </div>

        <div className="reel-hero__footer">
          <span className="mono">STORY / RHYTHM / FINISH</span>
          <a href="#spatial-reel" className="reel-hero__scroll" aria-label="Scroll to explore the film reel">
            <span className="mono">SCROLL TO EXPLORE</span>
            <ArrowDownRight size={17} aria-hidden="true" />
          </a>
          <span className="mono">INDEPENDENT VIDEO EDITING & POST-PRODUCTION</span>
        </div>
      </section>

      {/* ============================================================
          2. 3D SPATIAL FILM SHOWCASE (Real Firestore Videos)
      ============================================================ */}
      {status === "ready" && spatialProjects.length > 0 && (
        <section id="spatial-reel" className="home-spatial" data-theme="light">
          <div className="home-spatial__shell">
            <SpatialShowcase
              projects={spatialProjects}
              kicker="Interactive 3D showcase"
              heading="Explore the films in motion."
            />
          </div>
        </section>
      )}

      {/* Keep the existing post-production scene intact; it is the visual anchor
          between the cinematic opening and the selected project edit. */}
      <LayerScene
        kicker="Post-production disciplines"
        title={content.home.servicesTitle}
        emphasis={content.home.servicesEmphasis}
        description={content.home.servicesDescription}
        services={content.services}
        poster={(basePoster?.thumbnail) || ""}
        posterPortrait={basePoster ? getOrientation(basePoster) !== "landscape" : false}
      />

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
          4. PROCESS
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
        <ProcessTimeline steps={["Brief", "Shape", "Refine", "Finish"]} />
      </section>

      {/* ============================================================
          5. STUDIO IDENTITY
      ============================================================ */}
      <section className="home-studio" data-theme="light">
        <motion.div
          className="home-studio__index"
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT_ONCE}
          variants={fadeUp}
        >
          <p className="experience-kicker experience-kicker--light">
            <span aria-hidden="true" /> {content.about.kicker}
          </p>
          <p className="mono">BIG DAY / STUDIO</p>
        </motion.div>
        <motion.div
          className="home-studio__story"
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT_ONCE}
          variants={fadeUp}
        >
          <h2>
            {content.about.headlineLine1} <em>{content.about.headlineEmphasis}</em>
          </h2>
          <div>
            <p>{content.about.lead}</p>
            <Link to="/about" className="vf-link">
              About the studio <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* ============================================================
          6. CLOSING CTA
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
        <ClosingFan projects={projects} />
      </section>
    </div>
  );
}
