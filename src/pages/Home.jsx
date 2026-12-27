import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import {
  formatDuration,
  sortProjects,
} from "../utils/media.js";
import { getAspectRatio, getOrientation } from "../utils/orientation.js";
import useSiteContent from "../hooks/useSiteContent.js";
import useMediaPlacements, {
  resolvePlacedVideo,
  resolveShowcaseVideos,
} from "../hooks/useMediaPlacements.js";
import SmartVideo from "../components/SmartVideo";
import SafeThumbnail from "../components/SafeThumbnail.jsx";
import Seo from "../components/Seo";
import "../styles/pages/home-stage.css";

/* Set to false while your video host is out of bandwidth. */
const AUTOPLAY = true;
const EASE = [0.16, 1, 0.3, 1];
const WHATSAPP =
  "https://wa.me/2349065692168?text=Hello%20Mathew,%20I%20saw%20your%20work%20on%20BigDay%20and%20would%20like%20to%20discuss%20a%20project.";
const titleOf = (v) => v.title || "Untitled video";

const SERVICES = [
  ["Strategy", "Define the message before designing the solution.", "strategy"],
  [
    "Brand Identity",
    "Brands people instantly recognise and trust.",
    "brand-identity",
  ],
  [
    "Communication",
    "Motion, campaigns and explainers that connect.",
    "communication",
  ],
  [
    "Digital Experiences",
    "Products and websites built for long-term growth.",
    "digital-experiences",
  ],
];
const STEPS = [
  ["Discover", "We learn your story and goals."],
  ["Plan", "We map the edit before we cut."],
  ["Edit", "We shape footage into film."],
  ["Deliver", "Polished and on time."],
];
const STATS = [
  ["500+", "Videos edited"],
  ["50+", "Clients"],
  ["4K", "Quality delivery"],
];

/* Shared motion variants */
const group = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const rise = {
  hidden: { opacity: 0, y: 60, rotateX: -35, transformPerspective: 900 },
  show: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transformPerspective: 900,
    transition: { duration: 0.9, ease: EASE },
  },
};
const inView = {
  initial: "hidden",
  whileInView: "show",
  viewport: { once: true, amount: 0.15 },
};

/* Muted video that plays only while on screen. */
function AutoVideo({ video }) {
  const reduce = useReducedMotion();
  const allowed =
    AUTOPLAY &&
    !reduce &&
    !navigator.connection?.saveData &&
    video.displaySettings?.autoplay !== false;

  return (
    <span className="st-media">
      {allowed ? (
        <SmartVideo project={video} className="st-embed" threshold={0.3} />
      ) : video.thumbnail ? (
        <SafeThumbnail
          src={video.thumbnail}
          backup={video.archiveBackup}
          alt=""
        />
      ) : (
        <span className="st-card">{titleOf(video)}</span>
      )}
    </span>
  );
}

/* 3D tilt that follows the mouse. */
function Tilt({ children, className = "" }) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 170, damping: 18 });
  const ry = useSpring(0, { stiffness: 170, damping: 18 });
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      whileHover={{ scale: 1.02 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        rx.set((0.5 - (e.clientY - r.top) / r.height) * 10);
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 12);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

function Pop({ children }) {
  return (
    <motion.span
      className="st-pop"
      whileHover={{ y: -5, scale: 1.05 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 350, damping: 14 }}
    >
      {children}
    </motion.span>
  );
}

function Heading({ id, kicker, children }) {
  return (
    <motion.header variants={group} {...inView}>
      <motion.p className="vf-kicker" variants={rise}>
        {kicker}
      </motion.p>
      <motion.h2 id={id} variants={rise}>
        {children}
      </motion.h2>
    </motion.header>
  );
}

export default function Home() {
  const content = useSiteContent();
  const placements = useMediaPlacements();
  const reduce = useReducedMotion();
  const [videos, setVideos] = useState([]);
  const [status, setStatus] = useState("loading");
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  const zoom = useTransform(scrollY, [0, 900], [1, 1.2]);
  const lift = useTransform(scrollY, [0, 700], [0, -100]);

  useEffect(() => {
    let active = true;
    getVideos()
      .then((items) => {
        if (!active) return;
        setVideos(selectPublicVideos(items, "home"));
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Home video load failed:", error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const library = useMemo(() => sortProjects(videos, "featured"), [videos]);
  const placed = useMemo(
    () => resolvePlacedVideo(library, placements, "homeHero", "home"),
    [library, placements],
  );
  const selected = useMemo(
    () => resolveShowcaseVideos(library, placements, 6),
    [library, placements],
  );
  const background =
    [placed, ...library].find((v) => v && getOrientation(v) === "landscape") ||
    placed;

  return (
    <MotionConfig reducedMotion="user">
      <div className="st" data-theme="dark">
        <Seo
          title={content.seo.siteTitle}
          description={content.seo.defaultDescription}
        />
        <motion.div
          className="st-progress"
          style={{ scaleX: progress }}
          aria-hidden="true"
        />

        <section className="st-hero" aria-labelledby="st-title">
          <motion.div
            className={`st-bg${background && getOrientation(background) !== "landscape" ? " st-bg--soft" : ""}`}
            style={{ scale: reduce ? 1 : zoom }}
            aria-hidden="true"
          >
            {background && <AutoVideo key={background.id} video={background} />}
          </motion.div>
          <div className="st-shade" aria-hidden="true" />
          <motion.div style={{ y: reduce ? 0 : lift }}>
            <motion.div
              className="st-copy"
              variants={group}
              initial="hidden"
              animate="show"
            >
              <motion.p className="vf-kicker" variants={rise}>
                Big Day Studio
              </motion.p>
              <h1 id="st-title">
                <motion.span variants={rise}>Complex ideas deserve</motion.span>
                <motion.span variants={rise}>
                  <em>clear communication.</em>
                </motion.span>
              </h1>
              <motion.p variants={rise}>
                We help ambitious companies communicate ideas people understand
                through strategy, design and visual storytelling.
              </motion.p>
              <motion.div className="st-actions" variants={rise}>
                <Pop>
                  <Link to="/contact" className="btn btn-primary btn-lg">
                    Start a Project <ArrowUpRight size={17} />
                  </Link>
                </Pop>
                <Pop>
                  <Link to="/work" className="btn btn-secondary btn-lg">
                    Explore Our Work
                  </Link>
                </Pop>
              </motion.div>
            </motion.div>
          </motion.div>
          <motion.a
            href="#work"
            className="st-scroll"
            aria-label="Scroll to the work"
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <ArrowDown size={18} />
          </motion.a>
        </section>

        <div className="st-tape" aria-hidden="true">
          <motion.div
            animate={reduce ? undefined : { x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, ease: "linear", duration: 24 }}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>Strategy ✳ Design ✳ Storytelling ✳</span>
            ))}
          </motion.div>
        </div>

        <section
          className="st-section"
          id="work"
          data-theme="light"
          aria-labelledby="st-work"
        >
          <Heading id="st-work" kicker="Selected Work">
            Stories crafted <em>frame by frame.</em>
          </Heading>
          {status !== "ready" && (
            <p role="status">
              {status === "loading"
                ? "Loading work…"
                : "The work couldn’t load. Please refresh."}
            </p>
          )}
          {status === "ready" && selected.length === 0 && (
            <p>New work is on the way.</p>
          )}
          <ul className="st-wall">
            {selected.map((v, i) => (
              <motion.li
                key={v.id}
                style={{ "--r": getAspectRatio(v) }}
                variants={rise}
                {...inView}
              >
                <Tilt>
                  <Link to={`/work/${v.id}`}>
                    <span className="st-frame">
                      <AutoVideo video={v} />
                    </span>
                    <small>
                      {[
                        String(i + 1).padStart(2, "0"),
                        v.category,
                        formatDuration(v.duration),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                    <strong>{titleOf(v)}</strong>
                  </Link>
                </Tilt>
              </motion.li>
            ))}
          </ul>
        </section>

        <section className="st-section" aria-labelledby="st-clarity">
          <Heading id="st-clarity" kicker="How We Create Clarity">
            Every great project begins with <em>understanding.</em>
          </Heading>
          <motion.div className="st-grid" variants={group} {...inView}>
            {SERVICES.map(([name, text, slug]) => (
              <motion.div key={slug} variants={rise}>
                <Tilt className="st-panel">
                  <h3>{name}</h3>
                  <p>{text}</p>
                  <Link to={`/services/${slug}`} className="vf-link">
                    Learn More <ArrowUpRight size={15} />
                  </Link>
                </Tilt>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section
          className="st-section"
          data-theme="light"
          aria-labelledby="st-craft"
        >
          <Heading id="st-craft" kicker="The Craft">
            Raw footage, <em>refined.</em>
          </Heading>
          <motion.ol className="st-grid" variants={group} {...inView}>
            {STEPS.map(([name, text], i) => (
              <motion.li key={name} className="st-step" variants={rise}>
                <b>0{i + 1}</b>
                <h3>{name}</h3>
                <p>{text}</p>
              </motion.li>
            ))}
          </motion.ol>
        </section>

        <section className="st-section" aria-labelledby="st-about">
          <Heading id="st-about" kicker="About Big Day">
            We don’t just edit footage. <em>We build cinema.</em>
          </Heading>
          <motion.div className="st-grid" variants={group} {...inView}>
            {STATS.map(([number, label]) => (
              <motion.div key={label} className="st-stat" variants={rise}>
                <strong>{number}</strong>
                <span>{label}</span>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section className="st-section st-end" aria-labelledby="st-end">
          <Heading id="st-end" kicker="Start a Conversation">
            Have a project <em>in mind?</em>
          </Heading>
          <div className="st-actions">
            <Pop>
              <Link to="/contact" className="btn btn-primary btn-lg">
                Start a Conversation <ArrowUpRight size={17} />
              </Link>
            </Pop>
            <Pop>
              <a
                href={WHATSAPP}
                className="btn btn-secondary btn-lg"
                target="_blank"
                rel="noreferrer"
              >
                Talk on WhatsApp
              </a>
            </Pop>
          </div>
          <p>Ideas become powerful when people understand them.</p>
        </section>
      </div>
    </MotionConfig>
  );
}
