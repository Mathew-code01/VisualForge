import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import { VIEWPORT_ONCE, heroContainer, heroItem, staggerContainer, staggerItem } from "../utils/motion.js";
import useSiteContent from "../hooks/useSiteContent.js";
import SmartVideo from "../components/SmartVideo";
import Seo from "../components/Seo";
import PerspectiveStage from "../components/motion/PerspectiveStage";
import CinematicFrame from "../components/motion/CinematicFrame";
import FilmStrip from "../components/motion/FilmStrip";
import "../styles/pages/homeExperience.css";

function selectHeroProject(projects) {
  if (!projects.length) return null;
  const heroPlacement = projects.find(
    (item) =>
      Array.isArray(item.placement) &&
      item.placement.some((p) => p?.section === "home" && p?.position === "hero")
  );
  if (heroPlacement) return heroPlacement;
  const featured = projects.find((item) => item.featured);
  return featured || projects[0];
}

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
  const hero = useMemo(() => selectHeroProject(projects), [projects]);
  const selected = useMemo(() => {
    const prioritized = sortProjects(projects, "featured");
    return prioritized.slice(0, 4);
  }, [projects]);
  const reelProjects = useMemo(() => projects.slice(0, 8), [projects]);

  return (
    <div className="home-experience">
      <Seo
        title={content.seo.siteTitle}
        description={content.seo.defaultDescription}
      />

      <section className="experience-hero" data-theme="dark">
        <motion.div
          className="experience-hero__copy"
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
          <motion.div className="experience-hero__bottom" variants={heroItem}>
            <p>{content.home.subheadline}</p>
            <Link
              to="/work"
              className="experience-round-link"
              aria-label="Explore selected work"
            >
              <ArrowDownRight size={20} aria-hidden="true" />
            </Link>
          </motion.div>
          <motion.div className="experience-hero__meta" variants={heroItem}>
            <span>Selected archive</span>
            <span className="mono">
              {status === "loading"
                ? "Loading…"
                : `${String(selected.length).padStart(2, "0")} featured`}
            </span>
          </motion.div>
        </motion.div>

        <PerspectiveStage className="experience-hero__stage">
          <Link
            to={hero ? `/work/${hero.id}` : "/work"}
            className="experience-hero__frame"
            aria-label={
              hero
                ? `Watch ${hero.title || "featured film"}`
                : "Explore the work archive"
            }
          >
            {status === "loading" ? (
              <div className="experience-hero__loading vf-skeleton" role="status">
                <span>Loading published work…</span>
              </div>
            ) : hero ? (
              <SmartVideo project={hero} className="experience-hero__video" />
            ) : (
              <div
                className="experience-hero__empty"
                role={status === "error" ? "alert" : undefined}
              >
                {status === "error"
                  ? "Published work could not be loaded."
                  : "No films are currently published to the homepage."}
              </div>
            )}
            {hero && (
              <span className="experience-hero__play" aria-hidden="true">
                <Play size={17} fill="currentColor" />
              </span>
            )}
            <div className="experience-hero__frame-bar">
              <span className="experience-hero__frame-label">
                {hero?.title || "The film archive"}
              </span>
              {hero?.category && (
                <span className="experience-hero__frame-cat mono">
                  {hero.category}
                </span>
              )}
            </div>
          </Link>
        </PerspectiveStage>

        <span className="experience-hero__side-label mono" aria-hidden="true">
          BIG DAY / MOVING IMAGE
        </span>
      </section>

      <section
        className="home-selected"
        data-theme="light"
        aria-labelledby="selected-heading"
      >
        <header className="home-selected__header">
          <div>
            <p className="experience-kicker experience-kicker--light">
              A selection from the archive
            </p>
            <h2 id="selected-heading">
              {content.home.selectedTitle} <em>{content.home.selectedEmphasis}</em>
            </h2>
          </div>
          <Link className="vf-link" to="/work">
            Explore all work <ArrowRight size={16} aria-hidden="true" />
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

      {reelProjects.length > 1 && (
        <section className="home-reel" data-theme="dark" aria-label="Archive film strip">
          <div className="home-reel__head">
            <p className="experience-kicker">
              <span aria-hidden="true" /> Motion reel
            </p>
            <Link to="/work" className="vf-link">
              Full archive <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <FilmStrip projects={reelProjects} label="Scrollable film strip" />
        </section>
      )}

      <section className="home-services" data-theme="dark">
        <div className="home-services__intro">
          <p className="experience-kicker">The work behind the frame</p>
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

      <section className="home-approach" data-theme="light">
        <p className="experience-kicker experience-kicker--light">
          A considered process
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

      <section className="home-closing" data-theme="dark">
        <div className="home-closing__inner">
          <div>
            <p className="experience-kicker">{content.home.closingKicker}</p>
            <h2>
              {content.home.closingTitle}
              <br />
              <em>{content.home.closingEmphasis}</em>
            </h2>
          </div>
          <Link to="/contact" className="vf-link home-closing__link">
            Start a conversation <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
