import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDuration } from "../../utils/media.js";
import SmartVideo from "../SmartVideo";
import SafeThumbnail from "../SafeThumbnail.jsx";
import { getAspectRatio, getOrientation } from "../../utils/orientation";
import "../../styles/components/motion.css";

/**
 * Scroll-led spatial film deck.
 * The selected film remains interactive while the complete deck pitches,
 * banks and travels through perspective as the visitor moves through it.
 */
export default function SpatialShowcase({
  projects = [],
  heading = "Explore the films in motion.",
  kicker = "Spatial film deck",
}) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const count = projects.length;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const deckRotateX = useSpring(
    useTransform(scrollYProgress, [0, 0.48, 1], [11, 0, -9]),
    { stiffness: 86, damping: 24, mass: 0.7 }
  );
  const deckRotateZ = useSpring(
    useTransform(scrollYProgress, [0, 0.5, 1], [-3.5, 0, 2.5]),
    { stiffness: 80, damping: 25 }
  );
  const deckY = useSpring(
    useTransform(scrollYProgress, [0, 0.5, 1], [76, 0, -64]),
    { stiffness: 90, damping: 26 }
  );
  const deckScale = useSpring(
    useTransform(scrollYProgress, [0, 0.45, 1], [0.86, 1, 0.92]),
    { stiffness: 75, damping: 24 }
  );
  const glowOpacity = useTransform(scrollYProgress, [0, 0.45, 1], [0.28, 0.9, 0.24]);

  useEffect(() => {
    if (activeIndex >= count && count > 0) setActiveIndex(0);
  }, [activeIndex, count]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting && entry.intersectionRatio >= 0.18), { threshold: [0, 0.18, 0.35] });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const prev = useCallback(() => {
    if (count) setActiveIndex((current) => (current - 1 + count) % count);
  }, [count]);

  const next = useCallback(() => {
    if (count) setActiveIndex((current) => (current + 1) % count);
  }, [count]);

  useEffect(() => {
    if (!isInView) return undefined;
    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target?.closest?.("input, textarea, select")) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); prev(); }
      if (event.key === "ArrowRight") { event.preventDefault(); next(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isInView, prev, next]);

  if (!count) return null;

  const active = projects[activeIndex] || projects[0];
  const deckMotion = prefersReducedMotion
    ? undefined
    : { rotateX: deckRotateX, rotateZ: deckRotateZ, y: deckY, scale: deckScale };

  return (
    <section
      ref={sectionRef}
      className="vf-spatial"
      role="region"
      aria-label={heading}
      tabIndex={0}
    >
      <div className="vf-spatial__head">
        <div>
          <p className="vf-kicker">
            <span className="vf-kicker__dot" aria-hidden="true" />
            {kicker}
          </p>
          <h2 className="vf-spatial__title">{heading}</h2>
          <p className="vf-spatial__intro">
            Scroll to travel through the reel. Use left and right arrow keys while this section is in view.
          </p>
        </div>

        <div className="vf-spatial__controls">
          <span className="vf-spatial__counter mono" aria-live="polite">
            {String(activeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <button type="button" className="vf-spatial__btn" onClick={prev} aria-label="Previous film">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" className="vf-spatial__btn" onClick={next} aria-label="Next film">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="vf-spatial__stage">
        <motion.div className="vf-spatial__glow" aria-hidden="true" style={prefersReducedMotion ? undefined : { opacity: glowOpacity }} />
        <motion.div className="vf-spatial__deck" style={deckMotion}>
          {projects.map((project, index) => {
            let offset = index - activeIndex;
            if (offset > count / 2) offset -= count;
            if (offset < -count / 2) offset += count;

            const distance = Math.abs(offset);
            const visible = distance <= 2;
            const isCenter = offset === 0;
            const duration = formatDuration(project.duration);
            const ratio = getAspectRatio(project);
            const widthPercent = Math.min(100, (ratio / (16 / 9)) * 100);
            const heightPercent = Math.min(100, ((16 / 9) / ratio) * 100);

            const transformStyle = prefersReducedMotion
              ? {
                  x: `${offset * 52}%`,
                  scale: isCenter ? 1 : 0.86,
                  opacity: isCenter ? 1 : visible ? 0.55 : 0,
                  zIndex: 10 - distance,
                }
              : {
                  x: `${offset * 58}%`,
                  z: isCenter ? 100 : -distance * 170,
                  rotateY: offset * -29,
                  rotateZ: offset * (distance === 1 ? 1.8 : 3),
                  y: distance * 10,
                  scale: isCenter ? 1 : Math.max(0.68, 1 - distance * 0.16),
                  opacity: isCenter ? 1 : visible ? Math.max(0.28, 0.78 - distance * 0.25) : 0,
                  zIndex: 10 - distance,
                };

            return (
              <motion.div
                key={project.id}
                className={`vf-spatial__card ${isCenter ? "is-active" : ""}`}
                data-orientation={getOrientation(project)}
                initial={false}
                animate={transformStyle}
                transition={{ duration: prefersReducedMotion ? 0 : 0.72, ease: [0.18, 0.82, 0.22, 1] }}
                style={{
                  left: `${(100 - widthPercent) / 2}%`,
                  top: `${(100 - heightPercent) / 2}%`,
                  right: "auto",
                  bottom: "auto",
                  width: `${widthPercent}%`,
                  height: `${heightPercent}%`,
                  pointerEvents: visible ? "auto" : "none",
                }}
              >
                {isCenter ? (
                  <Link to={`/work/${project.id}`} className="vf-spatial__link" aria-label={`Watch ${project.title || "film"}`}>
                    <div className="vf-spatial__media">
                      <SmartVideo project={project} className="vf-spatial__live" threshold={0.18} rootMargin="100px" />
                      <span className="vf-spatial__badge mono">{project.category || "Film"}</span>
                      {duration && <span className="vf-spatial__dur mono">{duration}</span>}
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
                        <SafeThumbnail
                          src={project.thumbnail}
                          backup={project.archiveBackup}
                          alt=""
                        />
                      ) : (
                        <div className="vf-spatial__fallback" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <div className="vf-spatial__scroll-note" aria-hidden="true">
        <span className="vf-spatial__scroll-line" />
        <span>Scroll to move through the films</span>
        <span className="vf-spatial__scroll-line" />
      </div>

      <div className="vf-spatial__caption">
        <div>
          <h3>{active.title || "Untitled film"}</h3>
          <p>{[active.category, active.client || active.clientName, active.year].filter(Boolean).join(" · ") || "Published archive film"}</p>
        </div>
        <Link to={`/work/${active.id}`} className="btn btn-primary">
          Watch Film <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
