import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const KINDS = ["cut", "social", "titles", "grade"];
const pad = (n) => String(n).padStart(2, "0");

function useWide() {
  const query = "(min-width: 900px)";
  const [wide, setWide] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setWide(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

/** Abstract but legible stand-ins for what each discipline adds to a cut. */
function LayerArt({ kind }) {
  if (kind === "cut") {
    const rows = [
      [3, 5, 2, 4],
      [2, 2, 6, 3],
      [4, 3, 3, 3],
    ];
    return (
      <div className="ls-art ls-art--cut">
        {rows.map((row, r) => (
          <div className="ls-art__row" key={r}>
            {row.map((span, i) => (
              <span key={i} style={{ flex: span }} />
            ))}
          </div>
        ))}
        <i className="ls-art__playhead" />
      </div>
    );
  }
  if (kind === "social") {
    return (
      <div className="ls-art ls-art--social">
        <span />
        <span />
        <span />
      </div>
    );
  }
  if (kind === "titles") {
    return (
      <div className="ls-art ls-art--titles">
        <i />
        <b />
        <em />
      </div>
    );
  }
  return (
    <div className="ls-art ls-art--grade">
      <span className="ls-art__ramp" />
      <span className="ls-art__wheel" />
      <span className="ls-art__wheel" />
      <span className="ls-art__wheel" />
    </div>
  );
}

function Plane({ index, count, spread, isActive, dimmed, kind, label, poster, posterPortrait }) {
  const z = useTransform(spread, (v) => (index - (count - 1) / 2) * 118 * v);
  const isBase = index === 0;

  return (
    <motion.div className="ls-plane" style={{ z }}>
      <div
        className={[
          "ls-plane__face",
          isBase ? "ls-plane__face--base" : "ls-plane__face--layer",
          isActive ? "is-active" : "",
          dimmed ? "is-dimmed" : "",
        ].join(" ")}
      >
        {isBase ? (
          poster ? (
            <img src={poster} alt="" loading="lazy" decoding="async" className={posterPortrait ? "is-portrait" : ""} />
          ) : (
            <span className="ls-plane__blank" />
          )
        ) : (
          <>
            <LayerArt kind={kind} />
            <span className="ls-plane__tag mono">{label}</span>
          </>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Scroll-driven "layers of a cut" scene.
 * A real film frame sits at the base; each service is a layer above it. As the
 * visitor scrolls the stack separates in depth, orbits slightly, highlights
 * each service in turn, then reassembles. Pure CSS 3D + scroll progress: no
 * WebGL cost, and every word on screen is real, readable DOM text.
 */
export default function LayerScene({ kicker, title, emphasis, description, services, poster, posterPortrait = false }) {
  const sectionRef = useRef(null);
  const reduce = useReducedMotion();
  const wide = useWide();
  const interactive = wide && !reduce;
  const list = (services || []).slice(0, 4);
  const count = list.length + 1;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const fixed = useMotionValue(0.5);
  const progress = interactive ? scrollYProgress : fixed;

  const spread = useTransform(progress, [0, 0.14, 0.86, 1], interactive ? [0, 1, 1, 0] : [1, 1, 1, 1]);
  const rotateX = useTransform(progress, [0, 1], [50, 62]);
  const rotateZ = useTransform(progress, [0, 1], [-26, -44]);

  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!interactive || list.length === 0) return;
    const idx = Math.max(0, Math.min(list.length - 1, Math.floor(((v - 0.14) / 0.72) * list.length)));
    setActive((prev) => (prev === idx ? prev : idx));
  });
  const activeIndex = interactive ? active : -1;

  return (
    <section
      ref={sectionRef}
      className={`ls ${interactive ? "ls--pinned" : "ls--static"}`}
      data-theme="dark"
      style={interactive ? { height: `${100 + list.length * 46}svh` } : undefined}
      aria-labelledby="layers-heading"
    >
      <div className="ls__sticky">
        <div className="ls__copy">
          <p className="experience-kicker">
            <span aria-hidden="true" /> {kicker}
          </p>
          <h2 id="layers-heading">
            {title} <em>{emphasis}</em>
          </h2>
          {description && <p className="ls__desc">{description}</p>}

          <ol className="ls__list">
            {list.map((service, i) => (
              <li key={service.id} className={i === activeIndex ? "is-active" : ""}>
                <Link to={`/services#${service.id}`} className="ls__item">
                  <span className="ls__no mono">{service.number || pad(i + 1)}</span>
                  <span className="ls__item-body">
                    <strong>{service.name}</strong>
                    <span className="ls__summary">{service.summary}</span>
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>

          <Link to="/services" className="vf-link ls__all">
            See all services <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="ls__stage" aria-hidden="true">
          <motion.div className="ls__rig" style={{ rotateX, rotateZ }}>
            {Array.from({ length: count }, (_, i) => (
              <Plane
                key={i}
                index={i}
                count={count}
                spread={spread}
                kind={KINDS[(i - 1 + KINDS.length) % KINDS.length]}
                label={i > 0 ? `${pad(i)} · ${list[i - 1]?.name || ""}` : ""}
                poster={poster}
                posterPortrait={posterPortrait}
                isActive={activeIndex === i - 1 && i > 0}
                dimmed={activeIndex >= 0 && i > 0 && activeIndex !== i - 1}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
