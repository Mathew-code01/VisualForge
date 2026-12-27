import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Film } from "lucide-react";
import SmartVideo from "../SmartVideo";
import SafeThumbnail from "../SafeThumbnail.jsx";
import { formatDuration } from "../../utils/media";
import { getAspectCss, getOrientation } from "../../utils/orientation";

const pad = (n) => String(n).padStart(2, "0");

function useFinePointer() {
  const query = "(hover: hover) and (pointer: fine)";
  const [fine, setFine] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setFine(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return fine;
}

/**
 * Horizontal archive reel.
 *
 * - A real scroll container: touch swipe, trackpad, keyboard and the arrow
 *   buttons all work, and normal page scrolling is never hijacked.
 * - Cells show posters. At most ONE cell plays a live preview at a time: the
 *   hovered/focused card on desktop, the most visible card on touch devices.
 */
export default function FilmStrip({ projects, label = "Film archive reel" }) {
  const trackRef = useRef(null);
  const [activeId, setActiveId] = useState(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const fine = useFinePointer();
  const reduce = useReducedMotion();

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateEdges);
    };
    updateEdges();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [updateEdges, projects]);

  // Touch / coarse pointers: the most visible card becomes the one live preview.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || fine || reduce) return undefined;
    const ratios = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => ratios.set(entry.target.dataset.id, entry.intersectionRatio));
        let best = null;
        let bestRatio = 0.6;
        ratios.forEach((ratio, id) => {
          if (ratio >= bestRatio) {
            best = id;
            bestRatio = ratio;
          }
        });
        setActiveId(best);
      },
      { root: el, threshold: [0, 0.6, 0.8, 1] }
    );
    el.querySelectorAll("[data-id]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [fine, reduce, projects]);

  const step = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector("[data-id]");
    const width = (card?.getBoundingClientRect().width || 320) + 20;
    el.scrollBy({ left: direction * width * 2, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className="reel">
      <div
        className="reel__track"
        ref={trackRef}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        <ul className="reel__list">
          {projects.map((project, index) => {
            const duration = formatDuration(project.duration);
            const live = !reduce && activeId === project.id;
            return (
              <li className="reel__item" key={project.id} data-id={project.id} data-orientation={getOrientation(project)}>
                <Link
                  to={`/work/${project.id}`}
                  className="reel__card"
                  onPointerEnter={() => fine && setActiveId(project.id)}
                  onPointerLeave={() => fine && setActiveId(null)}
                  onFocus={() => setActiveId(project.id)}
                  onBlur={() => setActiveId(null)}
                >
                  <div className="reel__frame" style={{ aspectRatio: getAspectCss(project) }}>
                    {project.thumbnail ? (
                      <SafeThumbnail
                        className="reel__poster"
                        src={project.thumbnail}
                        backup={project.archiveBackup}
                        alt=""
                      />
                    ) : (
                      <div className="reel__poster reel__poster--empty" aria-hidden="true">
                        <Film size={26} />
                      </div>
                    )}
                    {live && <SmartVideo project={project} className="reel__live" threshold={0.2} />}
                    <span className="reel__no mono">{pad(index + 1)}</span>
                  </div>
                  <div className="reel__meta">
                    <strong>{project.title || "Untitled film"}</strong>
                    <span>{[project.category, duration].filter(Boolean).join(" · ")}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="reel__controls">
        <button
          type="button"
          className="reel__btn"
          onClick={() => step(-1)}
          disabled={edges.start}
          aria-label="Scroll the reel backwards"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="reel__btn"
          onClick={() => step(1)}
          disabled={edges.end}
          aria-label="Scroll the reel forwards"
        >
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
