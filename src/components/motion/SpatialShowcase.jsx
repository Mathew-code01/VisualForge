import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { formatDuration } from "../../utils/media.js";
import "../../styles/components/motion.css";

/**
 * 3D Spatial Film Showcase.
 * Orbits real published video projects in 3D perspective space (rotateY / translateZ)
 * with click, keyboard, and touch navigation plus reduced-motion fallback.
 */
export default function SpatialShowcase({
  projects = [],
  heading = "In 3D space.",
  kicker = "Spatial film deck",
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const count = projects.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) setActiveIndex(0);
  }, [activeIndex, count]);

  const prev = useCallback(() => {
    if (!count) return;
    setActiveIndex((current) => (current - 1 + count) % count);
  }, [count]);

  const next = useCallback(() => {
    if (!count) return;
    setActiveIndex((current) => (current + 1) % count);
  }, [count]);

  if (!count) return null;

  const active = projects[activeIndex] || projects[0];

  return (
    <div
      className="vf-spatial"
      role="region"
      aria-label={heading}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
    >
      <div className="vf-spatial__head">
        <div>
          <p className="vf-kicker">
            <span className="vf-kicker__dot" aria-hidden="true" />
            {kicker}
          </p>
          <h2 className="vf-spatial__title">{heading}</h2>
        </div>

        <div className="vf-spatial__controls">
          <span className="vf-spatial__counter mono" aria-live="polite">
            {String(activeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <button
            type="button"
            className="vf-spatial__btn"
            onClick={prev}
            aria-label="Previous film"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="vf-spatial__btn"
            onClick={next}
            aria-label="Next film"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="vf-spatial__stage">
        <div className="vf-spatial__glow" aria-hidden="true" />
        <div className="vf-spatial__deck">
          {projects.map((project, index) => {
            let offset = index - activeIndex;
            if (offset > count / 2) offset -= count;
            if (offset < -count / 2) offset += count;

            const abs = Math.abs(offset);
            const visible = abs <= 2;
            const isCenter = offset === 0;
            const duration = formatDuration(project.duration);

            const transformStyle = prefersReducedMotion
              ? {
                  x: `${offset * 52}%`,
                  scale: isCenter ? 1 : 0.86,
                  opacity: isCenter ? 1 : visible ? 0.55 : 0,
                  zIndex: 10 - abs,
                }
              : {
                  x: `${offset * 54}%`,
                  z: isCenter ? 60 : -abs * 140,
                  rotateY: offset * -26,
                  scale: isCenter ? 1 : Math.max(0.72, 1 - abs * 0.14),
                  opacity: isCenter ? 1 : visible ? Math.max(0.32, 0.82 - abs * 0.25) : 0,
                  zIndex: 10 - abs,
                };

            return (
              <motion.div
                key={project.id}
                className={`vf-spatial__card ${isCenter ? "is-active" : ""}`}
                initial={false}
                animate={transformStyle}
                transition={{ duration: prefersReducedMotion ? 0 : 0.52, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  pointerEvents: visible ? "auto" : "none",
                }}
              >
                {isCenter ? (
                  <Link
                    to={`/work/${project.id}`}
                    className="vf-spatial__link"
                    aria-label={`Watch ${project.title || "film"}`}
                  >
                    <div className="vf-spatial__media">
                      {project.thumbnail ? (
                        <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <div className="vf-spatial__fallback" aria-hidden="true" />
                      )}
                      <span className="vf-spatial__play" aria-hidden="true">
                        <Play size={20} fill="currentColor" />
                      </span>
                      <span className="vf-spatial__badge mono">
                        {project.category || "Film"}
                      </span>
                      {duration && (
                        <span className="vf-spatial__dur mono">{duration}</span>
                      )}
                    </div>
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="vf-spatial__select"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Focus ${project.title || "film"}`}
                  >
                    <div className="vf-spatial__media">
                      {project.thumbnail ? (
                        <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <div className="vf-spatial__fallback" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="vf-spatial__caption">
        <div>
          <h3>{active.title || "Untitled film"}</h3>
          <p>
            {[active.category, active.client || active.clientName, active.year]
              .filter(Boolean)
              .join(" · ") || "Published archive film"}
          </p>
        </div>
        <Link to={`/work/${active.id}`} className="btn btn-primary">
          Watch Film <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
