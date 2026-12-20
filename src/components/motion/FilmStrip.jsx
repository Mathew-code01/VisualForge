import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import { formatDuration } from "../../utils/media.js";
import "../../styles/components/motion.css";

/**
 * Horizontal editorial film-strip reel driven subtly by vertical scroll
 * on desktop while staying touch-scrollable on mobile.
 */
export default function FilmStrip({ projects = [], label = "Archive reel" }) {
  const sectionRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const x = useSpring(useTransform(scrollYProgress, [0, 1], ["1%", "-18%"]), { stiffness: 72, damping: 25, mass: 0.8 });

  if (!projects.length) return null;

  return (
    <div ref={sectionRef} className="vf-filmstrip" aria-label={label}>
      <motion.div
        className="vf-filmstrip__track"
        style={prefersReducedMotion ? undefined : { x }}
      >
        {projects.map((project, index) => {
          const duration = formatDuration(project.duration);
          return (
            <Link
              key={project.id}
              to={`/work/${project.id}`}
              className="vf-filmstrip__cell"
              aria-label={`Watch ${project.title || "film"}`}
            >
              <div className="vf-filmstrip__frame">
                {project.thumbnail ? (
                  <img
                    src={project.thumbnail}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="vf-filmstrip__fallback" aria-hidden="true" />
                )}
                <span className="vf-filmstrip__index mono">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {duration && (
                  <span className="vf-filmstrip__dur mono">{duration}</span>
                )}
                <span className="vf-filmstrip__play" aria-hidden="true">
                  <Play size={14} fill="currentColor" />
                </span>
              </div>
              <div className="vf-filmstrip__meta">
                <span>{project.title || "Untitled film"}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </motion.div>
    </div>
  );
}
