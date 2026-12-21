import { useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight, MoveUpRight } from "lucide-react";
import SmartVideo from "../SmartVideo";
import AmbientDepthCanvas from "./AmbientDepthCanvas";
import "../../styles/components/cinematic-home-hero.css";

function getAspect(project) {
  const match = String(project?.resolution || "").match(/(\d+)\s*[x×]\s*(\d+)/i);
  if (!match) return "16 / 9";
  return Number(match[1]) < Number(match[2]) ? "9 / 16" : "16 / 9";
}

function ProjectFrame({ project, index, className = "" }) {
  if (!project) return null;
  return (
    <Link
      to={`/work/${project.id}`}
      className={`ch-hero__orbit-frame ${className}`}
      aria-label={`View ${project.title || "featured film"}`}
    >
      <div className="ch-hero__orbit-image">
        {project.thumbnail ? (
          <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
        ) : (
          <div className="ch-hero__orbit-empty" aria-hidden="true">
            <span className="mono">{String(index + 1).padStart(2, "0")}</span>
          </div>
        )}
      </div>
      <span className="ch-hero__orbit-index mono">{String(index + 1).padStart(2, "0")}</span>
      <span className="ch-hero__orbit-title">{project.title || "Untitled film"}</span>
      <MoveUpRight size={14} aria-hidden="true" />
    </Link>
  );
}

export default function CinematicHomeHero({
  content,
  projects = [],
  featuredProject = null,
  status = "loading",
}) {
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const featured = featuredProject || projects[0] || null;
  const supportingProjects = useMemo(
    () => projects.filter((project) => project.id !== featured?.id && project.thumbnail).slice(0, 3),
    [projects, featured?.id]
  );
  const aspect = getAspect(featured);
  const hasFeaturedMedia = Boolean(
    featured?.url || featured?.thumbnail || (featured?.platform === "vimeo" && featured?.resourceId)
  );

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const mediaY = useTransform(scrollYProgress, [0, 1], ["0%", "13%"]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const mediaRotateX = useTransform(scrollYProgress, [0, 1], [0, -7]);
  const copyY = useTransform(scrollYProgress, [0, 1], ["0%", "-12%"]);
  const orbitY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);

  const mediaMotion = reduceMotion
    ? undefined
    : { y: mediaY, scale: mediaScale, rotateX: mediaRotateX };
  const copyMotion = reduceMotion ? undefined : { y: copyY };
  const orbitMotion = reduceMotion ? undefined : { y: orbitY };

  return (
    <section ref={sectionRef} className="ch-hero" data-theme="dark" aria-labelledby="ch-hero-title">
      <div className="ch-hero__atmosphere" aria-hidden="true">
        <div className="ch-hero__orb ch-hero__orb--one" />
        <div className="ch-hero__orb ch-hero__orb--two" />
        <div className="ch-hero__grid" />
      </div>
      <AmbientDepthCanvas className="ch-hero__depth" />

      <div className="ch-hero__inner">
        <motion.div className="ch-hero__copy" style={copyMotion}>
          <motion.p
            className="ch-hero__eyebrow"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="ch-hero__eyebrow-dot" />
            {content?.kicker || "Independent editing & post-production"}
          </motion.p>

          <motion.h1
            id="ch-hero-title"
            initial={reduceMotion ? false : { opacity: 0, y: 34, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {content?.headlineLine1 || "Make the"}
            <br />
            <em>{content?.headlineEmphasis || "moment"}</em>{" "}
            {content?.headlineLine2 || "mean more."}
          </motion.h1>

          <motion.p
            className="ch-hero__lead"
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            {content?.subheadline ||
              "Campaign films, brand stories, and short-form edits shaped with a clear point of view."}
          </motion.p>

          <motion.div
            className="ch-hero__actions"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link to="/work" className="ch-hero__primary">
              Explore the work <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <span className="ch-hero__availability">
              <span />
              {status === "ready" ? `${projects.length} published films` : "Film-led post-production"}
            </span>
          </motion.div>
        </motion.div>

        <div className={`ch-hero__stage ${aspect === "9 / 16" ? "is-portrait" : ""}`}>
          <motion.div className="ch-hero__media-shell" style={mediaMotion}>
            <div className="ch-hero__media-topline">
              <span className="mono">BIG DAY / MOVING IMAGE</span>
              <span className="mono">{featured ? "FEATURED FILM" : "THE FILM ARCHIVE"}</span>
            </div>

            {featured && hasFeaturedMedia ? (
              <Link
                to={`/work/${featured.id}`}
                className="ch-hero__featured-link"
                aria-label={`Open featured film: ${featured.title || "Untitled film"}`}
              >
                <div className="ch-hero__featured-media">
                  <SmartVideo
                    project={{
                      ...featured,
                      displaySettings: {
                        ...(featured.displaySettings || {}),
                        autoplay: true,
                        muted: true,
                        loop: true,
                      },
                    }}
                    className="ch-hero__video"
                    threshold={0.05}
                    rootMargin="120px"
                  />
                  <div className="ch-hero__media-caption">
                    <span className="mono">01 / IN THE FRAME</span>
                    <span>{featured.title || "Featured film"}</span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </div>
                </div>
              </Link>
            ) : (
              <div className="ch-hero__empty-stage">
                <div className="ch-hero__empty-crosshair" aria-hidden="true" />
                <span className="mono">A FRAME IS WAITING</span>
                <p>
                  Published films will appear here when they are available in the work archive.
                </p>
                {status === "error" && <small>The archive could not be reached just now.</small>}
              </div>
            )}

            <div className="ch-hero__media-foot">
              <span className="ch-hero__media-foot-line" />
              <span className="mono">{featured?.category || "EDIT / MOTION / FINISH"}</span>
              <span className="mono">{featured?.year || "SELECTED WORK"}</span>
            </div>
          </motion.div>

          <motion.div className="ch-hero__orbit" style={orbitMotion} aria-label="More selected films">
            {supportingProjects.map((project, index) => (
              <ProjectFrame
                key={project.id}
                project={project}
                index={index + 2}
                className={`ch-hero__orbit-frame--${index + 1}`}
              />
            ))}
            <div className="ch-hero__orbit-stamp" aria-hidden="true">
              <span>FRAME</span>
              <strong>BY</strong>
              <span>FRAME</span>
            </div>
          </motion.div>
        </div>

        <div className="ch-hero__bottom">
          <div className="ch-hero__bottom-label">
            <span className="mono">01 — 04</span>
            <span>Stories shaped in the edit</span>
          </div>
          <a href="#spatial-reel" className="ch-hero__scroll">
            <span className="mono">SCROLL TO EXPLORE</span>
            <ArrowDown size={15} aria-hidden="true" />
          </a>
          <div className="ch-hero__bottom-rule" />
        </div>
      </div>
    </section>
  );
}
