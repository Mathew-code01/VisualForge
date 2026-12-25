import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Play,
  Sparkles,
} from "lucide-react";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import useSiteContent from "../hooks/useSiteContent.js";
import useMediaPlacements, {
  resolvePlacedVideo,
  resolveShowcaseVideos,
} from "../hooks/useMediaPlacements.js";
import SmartVideo from "../components/SmartVideo";
import Seo from "../components/Seo";
import LayerScene from "../components/home/LayerScene";
import ProcessTimeline from "../components/home/ProcessTimeline";
import ClosingFan from "../components/home/ClosingFan";
import { describeFormat, getAspectCss, getOrientation } from "../utils/orientation";
import "../styles/pages/home-cinema.css";
import "../styles/pages/homeExperience.css";
import "../styles/pages/reelHero.css";
import "../styles/pages/home-editorial.css";

const EASE = [0.16, 1, 0.3, 1];

function PageProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      className="bd-home-progress"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}

function Reveal({ children, className = "", delay = 0, as = "div" }) {
  const reduce = useReducedMotion();
  const Component = motion[as] || motion.div;

  return (
    <Component
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 34, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: reduce ? 0.2 : 0.9, delay, ease: EASE }}
    >
      {children}
    </Component>
  );
}

function FilmCard({ project, index }) {
  const reduce = useReducedMotion();
  const orientation = getOrientation(project);
  const duration = formatDuration(project.duration);
  const client = project.client || project.clientName;
  const span = orientation === "portrait" ? 4 : orientation === "square" ? 5 : 7;

  return (
    <motion.article
      className={"bd-film-card bd-film-card--" + orientation}
      data-orientation={orientation}
      style={{ "--film-span": span }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 42, clipPath: "inset(12% 0 0 0)" }}
      whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0, clipPath: "inset(0% 0 0 0)" }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduce ? 0.01 : 0.85, delay: reduce ? 0 : Math.min(index % 3, 2) * 0.08, ease: EASE }}
      whileHover={reduce ? undefined : { y: -7 }}
    >
      <Link
        to={"/work/" + project.id}
        className="bd-film-card__link"
        aria-label={"Watch " + (project.title || "film")}
      >
        <div
          className="bd-film-card__visual"
          style={{ aspectRatio: getAspectCss(project) }}
        >
          {project.thumbnail ? (
            <img
              src={project.thumbnail}
              alt=""
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="bd-film-card__fallback" aria-hidden="true">
              <Play size={24} />
            </div>
          )}
          <span className="bd-film-card__index mono">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="bd-film-card__format mono">
            {describeFormat(project)}
          </span>
          {duration && (
            <span className="bd-film-card__duration mono">{duration}</span>
          )}
          <span className="bd-film-card__play" aria-hidden="true">
            <Play size={17} fill="currentColor" />
          </span>
        </div>

        <div className="bd-film-card__caption">
          <div>
            <h3>{project.title || "Untitled film"}</h3>
            <p>{[client, project.category].filter(Boolean).join(" / ") || "Moving image"}</p>
          </div>
          <span className="bd-film-card__arrow" aria-hidden="true">
            <ArrowUpRight size={19} />
          </span>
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
  const reduce = useReducedMotion();

  useEffect(() => {
    let active = true;

    getVideos()
      .then((items) => {
        if (!active) return;
        setVideos(selectPublicVideos(items, "home"));
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Home film archive failed to load:", error);
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const projects = useMemo(() => sortProjects(videos, "featured"), [videos]);
  const placedHero = useMemo(
    () => resolvePlacedVideo(projects, placements, "homeHero", "home"),
    [projects, placements]
  );
  const selected = useMemo(
    () => resolveShowcaseVideos(projects, placements, 5),
    [projects, placements]
  );

  // A widescreen hero is never filled with portrait or square footage.
  // If the admin's chosen hero is vertical, use the next suitable landscape film.
  const hero = useMemo(() => {
    const candidates = [placedHero, ...projects].filter(Boolean);
    return candidates.find(
      (project) =>
        getOrientation(project) === "landscape" &&
        (project.thumbnail || project.url)
    ) || null;
  }, [placedHero, projects]);

  // LayerScene gets the best available poster and receives its true orientation.
  const basePoster = useMemo(() => {
    const pool = [...selected, ...projects].filter((project) => project?.thumbnail);
    return (
      pool.find((project) => getOrientation(project) === "landscape") ||
      pool[0] ||
      null
    );
  }, [selected, projects]);

  const filmCount = String(projects.length).padStart(2, "0");

  return (
    <div className="home-experience bd-home">
      <Seo
        title={content.seo.siteTitle}
        description={content.seo.defaultDescription}
      />
      <PageProgress />

      <section className="bd-home-hero" aria-labelledby="bd-home-title">
        <div className="bd-home-hero__media" aria-hidden="true">
          {hero ? (
            <SmartVideo
              project={hero}
              className="bd-home-hero__video"
              threshold={0.02}
              rootMargin="0px"
            />
          ) : (
            <div className="bd-home-hero__fallback" />
          )}
        </div>
        <div className="bd-home-hero__shade" aria-hidden="true" />
        <div className="bd-home-hero__texture" aria-hidden="true" />

        <div className="bd-home-hero__topline">
          <span className="bd-home-eyebrow">
            <span className="bd-live-dot" />
            BIG DAY STUDIO <i>/</i> MOVING IMAGE
          </span>
          <span className="bd-home-hero__count mono">
            {status === "ready" ? filmCount + " FILMS IN THE ARCHIVE" : "THE FILM ARCHIVE"}
          </span>
        </div>

        <div className="bd-home-hero__main">
          <motion.div
            className="bd-home-hero__copy"
            initial={reduce ? false : "hidden"}
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: reduce ? 0 : 0.11, delayChildren: reduce ? 0 : 0.12 } },
            }}
          >
            <motion.p
              className="bd-home-hero__kicker"
              variants={{
                hidden: { opacity: 0, y: 18 },
                show: { opacity: 1, y: 0, transition: { duration: reduce ? 0.01 : 0.7, ease: EASE } },
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              {content.home.kicker}
            </motion.p>

            <motion.h1
              id="bd-home-title"
              variants={{
                hidden: { opacity: 0, y: 42, filter: "blur(12px)" },
                show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: reduce ? 0.01 : 1.05, ease: EASE } },
              }}
            >
              <span className="bd-home-hero__line">Not a</span>
              <span className="bd-home-hero__line bd-home-hero__outline">portfolio.</span>
              <span className="bd-home-hero__line bd-home-hero__last">
                A place to <em>press play.</em>
              </span>
            </motion.h1>

            <motion.p
              className="bd-home-hero__lead"
              variants={{
                hidden: { opacity: 0, y: 22 },
                show: { opacity: 1, y: 0, transition: { duration: reduce ? 0.01 : 0.8, ease: EASE } },
              }}
            >
              {content.home.subheadline}
            </motion.p>

            <motion.div
              className="bd-home-hero__actions"
              variants={{
                hidden: { opacity: 0, y: 18 },
                show: { opacity: 1, y: 0, transition: { duration: reduce ? 0.01 : 0.75, ease: EASE } },
              }}
            >
              <Link to="/work" className="bd-home-button bd-home-button--light">
                <span>Explore the films</span>
                <span className="bd-home-button__icon"><ArrowUpRight size={17} /></span>
              </Link>
              <Link to="/contact" className="bd-home-hero__contact">
                Have a project in mind? <strong>Let’s talk</strong>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>

          {hero && (
            <motion.aside
              className="bd-home-now"
              initial={reduce ? false : { opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: reduce ? 0.01 : 0.9, delay: reduce ? 0 : 0.75, ease: EASE }}
            >
              <span className="bd-home-now__label mono">ON THE SCREEN / 001</span>
              <strong>{hero.title || "Featured film"}</strong>
              <span>{[hero.client || hero.clientName, hero.category, formatDuration(hero.duration)].filter(Boolean).join(" · ")}</span>
              <Link to={"/work/" + hero.id}>
                Watch this film <ArrowUpRight size={14} />
              </Link>
            </motion.aside>
          )}
        </div>

        <div className="bd-home-hero__bottom">
          <span className="mono">STORY / RHYTHM / FEELING</span>
          <a href="#film-archive" className="bd-home-scroll">
            <span>SCROLL TO EXPLORE</span>
            <span className="bd-home-scroll__icon"><ArrowDown size={16} /></span>
          </a>
          <span className="mono">INDEPENDENT EDITING & POST-PRODUCTION</span>
        </div>
      </section>

      <div className="bd-home-marquee" aria-label="Video editing disciplines">
        <div className="bd-home-marquee__track" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div className="bd-home-marquee__group" key={copy}>
              {["BRAND FILMS", "CAMPAIGNS", "SHORT FORM", "STORY-LED EDITS", "MOTION", "COLOUR"].map((item) => (
                <span key={item}>{item}<i>✳</i></span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="bd-home-archive" id="film-archive" aria-labelledby="bd-archive-title">
        <div className="bd-home-section-head">
          <Reveal className="bd-home-section-head__copy">
            <p className="bd-home-section-kicker"><span /> THE MOVING IMAGE ARCHIVE</p>
            <h2 id="bd-archive-title">
              Don’t just scroll.<br />
              <em>Stay for the story.</em>
            </h2>
            <p className="bd-home-section-intro">
              A collection of campaigns, brand films, experiments and moments.
              Different formats. Different energies. One reason to hit play.
            </p>
          </Reveal>
          <Reveal className="bd-home-archive__aside" delay={0.12}>
            <span className="bd-home-archive__number mono">{status === "ready" ? filmCount : "—"}</span>
            <span>published films<br />and counting</span>
            <Link to="/work" className="bd-home-inline-link">
              Open the full archive <ArrowUpRight size={16} />
            </Link>
          </Reveal>
        </div>

        {status === "loading" && (
          <div className="bd-home-loading" aria-label="Loading films">
            {[0, 1, 2].map((item) => <span key={item} />)}
          </div>
        )}

        {status === "error" && (
          <p className="bd-home-state" role="alert">
            The film archive is temporarily unavailable. Please visit the{" "}
            <Link to="/work">full work archive</Link> shortly.
          </p>
        )}

        {status === "ready" && projects.length === 0 && (
          <p className="bd-home-state">
            New films are being prepared. Visit the <Link to="/work">work archive</Link> soon.
          </p>
        )}

        {status === "ready" && projects.length > 0 && (
          <div className="bd-home-film-grid">
            {projects.map((project, index) => (
              <FilmCard key={project.id} project={project} index={index} />
            ))}
          </div>
        )}

        <div className="bd-home-archive__foot">
          <span className="mono">END OF THIS CUT / MORE IN THE ARCHIVE</span>
          <Link to="/work" className="bd-home-button bd-home-button--dark">
            <span>See every film</span>
            <span className="bd-home-button__icon"><ArrowRight size={17} /></span>
          </Link>
        </div>
      </section>

      <LayerScene
        kicker="The craft behind every frame"
        title={content.home.servicesTitle}
        emphasis={content.home.servicesEmphasis}
        description={content.home.servicesDescription}
        services={content.services}
        poster={basePoster?.thumbnail || ""}
        posterPortrait={basePoster ? getOrientation(basePoster) === "portrait" : false}
      />

      <section className="bd-home-process" data-theme="light">
        <Reveal className="bd-home-process__heading">
          <p className="bd-home-section-kicker"><span /> THE ART OF THE CUT</p>
          <h2>
            Every frame has a purpose.<br />
            <em>Every cut moves you forward.</em>
          </h2>
          <p>
            The best edit doesn’t call attention to itself. It makes the message
            clearer, the feeling stronger and the final film impossible to forget.
          </p>
        </Reveal>
        <ProcessTimeline steps={["Understand", "Shape", "Refine", "Deliver"]} />
      </section>

      <section className="bd-home-studio" data-theme="dark">
        <Reveal className="bd-home-studio__index">
          <span className="bd-home-section-kicker bd-home-section-kicker--dark"><span /> {content.about.kicker}</span>
          <span className="mono">BIG DAY / STUDIO NOTES</span>
        </Reveal>
        <div className="bd-home-studio__body">
          <Reveal className="bd-home-studio__statement">
            <h2>
              {content.about.headlineLine1}{" "}
              <em>{content.about.headlineEmphasis}</em>
            </h2>
          </Reveal>
          <Reveal className="bd-home-studio__copy" delay={0.12}>
            <p>{content.about.lead}</p>
            <Link to="/about" className="bd-home-inline-link bd-home-inline-link--light">
              Get to know the studio <ArrowUpRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="bd-home-closing" data-theme="dark">
        <div className="bd-home-closing__orb" aria-hidden="true" />
        <div className="bd-home-closing__topline">
          <span className="mono">THE NEXT FRAME IS YOURS</span>
          <span className="mono">BIG DAY / 2026</span>
        </div>
        <div className="bd-home-closing__body">
          <Reveal className="bd-home-closing__copy">
            <p className="bd-home-section-kicker bd-home-section-kicker--dark"><span /> {content.home.closingKicker}</p>
            <h2>
              Have a story?<br />
              <em>Let’s make it move.</em>
            </h2>
            <p className="bd-home-closing__note">
              Tell us what you’re making. We’ll help shape the next cut.
            </p>
            <Link to="/contact" className="bd-home-button bd-home-button--light">
              <span>Start a conversation</span>
              <span className="bd-home-button__icon"><ArrowUpRight size={17} /></span>
            </Link>
          </Reveal>
          <div className="bd-home-closing__fan">
            <ClosingFan projects={selected.length ? selected : projects} />
          </div>
        </div>
        <div className="bd-home-closing__footer">
          <span className="mono">MAKE THE MOMENT MEAN MORE.</span>
          <Link to="/work">BACK TO THE FILMS <ArrowUpRight size={13} /></Link>
        </div>
      </section>
    </div>
  );
}
