import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import SmartVideo from "../SmartVideo";
import SafeThumbnail from "../SafeThumbnail.jsx";
import { formatDuration } from "../../utils/media";
import { getAspectCss, getOrientation } from "../../utils/orientation";
import "../../styles/components/hero-screen.css";

const Marks = () => (
  <>
    <span className="hs__mark hs__mark--tl" aria-hidden="true" />
    <span className="hs__mark hs__mark--tr" aria-hidden="true" />
    <span className="hs__mark hs__mark--bl" aria-hidden="true" />
    <span className="hs__mark hs__mark--br" aria-hidden="true" />
  </>
);

/**
 * The hero "screening window".
 * The film itself is the hero: it is shown at full brightness inside a frame
 * and lit by a glow taken from its own poster, instead of being dimmed behind
 * a scrim. Everything is a real link to the film's page, and there is no play
 * icon because nothing here is a player.
 */
export default function HeroScreen({
  hero,
  status,
  label = "Now screening",
  cinematic = false,
}) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 90, damping: 18 });
  const sy = useSpring(py, { stiffness: 90, damping: 18 });
  const rotateY = useTransform(sx, [0, 1], [-5, 5]);
  const rotateX = useTransform(sy, [0, 1], [4, -4]);

  const onMove = (event) => {
    // Mouse only: touch and pen never trigger tilt, and reduced motion disables it.
    if (reduce || event.pointerType !== "mouse" || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    px.set((event.clientX - box.left) / box.width);
    py.set((event.clientY - box.top) / box.height);
  };
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  const duration = hero ? formatDuration(hero.duration) : "";
  const meta = hero
    ? [hero.category, duration].filter(Boolean).join(" · ")
    : "";

  return (
    <div
      className={`hs ${cinematic ? "hs--cinematic" : ""}`}
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {(hero?.thumbnail || hero?.archiveBackup?.status === "ready") && (
        <SafeThumbnail
          className="hs__ambient"
          src={hero.thumbnail}
          backup={hero.archiveBackup}
          alt=""
        />
      )}

      <motion.div
        className="hs__stage"
        initial={
          cinematic && !reduce
            ? {
                opacity: 0.78,
                scale: 1.025,
                y: 12,
              }
            : false
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{
          duration: cinematic && !reduce ? 0.82 : 0,
          ease: [0.18, 0.82, 0.22, 1],
        }}
        style={reduce ? undefined : { rotateX, rotateY }}
      >
        <div
          className="hs__frame"
          data-orientation={hero ? getOrientation(hero) : "landscape"}
        >
          <Marks />
          <span className="hs__badge mono">{hero ? label : "Big Day"}</span>
          {hero ? (
            <Link
              to={`/work/${hero.id}`}
              className="hs__screen"
              style={{ aspectRatio: getAspectCss(hero) }}
              aria-label={`Watch ${hero.title || "featured film"}`}
            >
              <SmartVideo project={hero} className="hs__video" threshold={0.2} />
              <span className="hs__caption">
                <span className="hs__caption-text">
                  <strong>{hero.title || "Untitled film"}</strong>
                  {meta && <span>{meta}</span>}
                </span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <div className="hs__screen hs__screen--empty" role="status">
              <span className="hs__wordmark">Big Day</span>
              <span className="hs__empty-note mono">
                {status === "loading"
                  ? "Loading the reel…"
                  : status === "error"
                    ? "The film archive is temporarily unavailable."
                    : "Published films will appear here."}
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
