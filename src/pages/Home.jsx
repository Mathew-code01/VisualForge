import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, ArrowUpRight, RefreshCw } from "lucide-react";
import { getVideos } from "../firebase/uploadVideo.js";
import { subscribeVideoMetadataCache } from "../firebase/videoMetadataCache.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import {
  describeFormat,
  getAspectCss,
  getOrientation,
} from "../utils/orientation.js";
import { buildShowcaseRows } from "../utils/showcaseLayout.js";
import useSiteContent from "../hooks/useSiteContent.js";
import useMediaPlacements, {
  resolvePlacedVideo,
  resolveShowcaseVideos,
} from "../hooks/useMediaPlacements.js";
import SmartVideo from "../components/SmartVideo";
import SafeThumbnail from "../components/SafeThumbnail.jsx";
import SectionErrorBoundary from "../components/SectionErrorBoundary.jsx";
import Seo from "../components/Seo";
import "../styles/pages/home-stage.css";

const AUTOPLAY = true;
const EASE = [0.16, 1, 0.3, 1];
const WHATSAPP =
  "https://wa.me/2349065692168?text=Hello%20Mathew,%20I%20saw%20your%20work%20on%20BigDay%20and%20would%20like%20to%20discuss%20a%20project.";
const titleOf = (v) => v?.title || "Untitled video";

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
const group = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const rise = {
  hidden: { opacity: 0, y: 36, rotateX: -18, transformPerspective: 900 },
  show: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transformPerspective: 900,
    transition: { duration: 0.85, ease: EASE },
  },
};
const heroLine = {
  hidden: { opacity: 0, y: "105%" },
  show: {
    opacity: 1,
    y: "0%",
    transition: { duration: 0.85, ease: EASE },
  },
};
const inView = {
  initial: "hidden",
  whileInView: "show",
  viewport: { once: true, amount: 0.15 },
};

/* Muted video that autoplays when visible in the viewport. */
function AutoVideo({
  video,
  priority = 10,
  threshold = 0.25,
  eager = false,
  hideErrorBadge = false,
  showPlayAffordance = true,
}) {
  const reduce = useReducedMotion();
  const saveData =
    typeof navigator !== "undefined" && Boolean(navigator.connection?.saveData);
  const allowed =
    AUTOPLAY &&
    !reduce &&
    !saveData &&
    video?.displaySettings?.autoplay !== false;

  if (!video) return null;

  return (
    <span className="st-media">
      {allowed ? (
        <SmartVideo
          project={video}
          className="st-embed"
          threshold={threshold}
          priority={priority}
          eager={eager}
          hideErrorBadge={hideErrorBadge}
          showPlayAffordance={showPlayAffordance}
        />
      ) : video.thumbnail ? (
        <SafeThumbnail
          src={video.thumbnail}
          backup={video.archiveBackup}
          alt=""
          loading={eager ? "eager" : "lazy"}
        />
      ) : (
        <span className="st-card">{titleOf(video)}</span>
      )}
    </span>
  );
}

/* Gentle 3D tilt that follows a fine mouse pointer. */
function Tilt({ children, className = "", strength = 8 }) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 170, damping: 20 });
  const ry = useSpring(0, { stiffness: 170, damping: 20 });
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      whileHover={reduce ? undefined : { y: -3 }}
      transition={{ duration: 0.35, ease: EASE }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        rx.set((0.5 - (e.clientY - r.top) / r.height) * strength);
        ry.set(((e.clientX - r.left) / r.width - 0.5) * strength * 1.15);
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
      whileHover={{ y: -3, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 360, damping: 18 }}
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

/* Architectural 3D cinema deck for the homepage hero. */
function HeroCinemaStage({ primaryVideo, companionVideo }) {
  const reduce = useReducedMotion();
  const stageRef = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), {
    stiffness: 120,
    damping: 20,
    mass: 0.6,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), {
    stiffness: 120,
    damping: 20,
    mass: 0.6,
  });

  const handlePointerMove = (e) => {
    if (reduce || e.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const primaryFormat = primaryVideo ? describeFormat(primaryVideo) : "Widescreen";
  const primaryDuration = primaryVideo ? formatDuration(primaryVideo.duration) : "";

  return (
    <div
      ref={stageRef}
      className="st-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="st-stage__halo" aria-hidden="true" />

      <motion.div
        className="st-deck"
        style={
          reduce
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        initial={reduce ? false : { opacity: 0, scale: 0.94, rotateY: -10 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ duration: 1.05, ease: EASE, delay: 0.12 }}
      >
        {/* Back architectural depth frame */}
        <div className="st-deck__backplate" aria-hidden="true">
          <span className="st-deck__tick st-deck__tick--tl" />
          <span className="st-deck__tick st-deck__tick--tr" />
          <span className="st-deck__tick st-deck__tick--bl" />
          <span className="st-deck__tick st-deck__tick--br" />
          <span className="st-deck__rail mono">
            <span>BIG DAY / MASTER DECK</span>
            <span>{primaryFormat.toUpperCase()}</span>
          </span>
        </div>

        {/* Primary cinema monitor plane */}
        <div className="st-deck__monitor">
          <div className="st-deck__monitor-bar" aria-hidden="true">
            <span className="st-deck__dots">
              <i />
              <i />
              <i />
            </span>
            <span className="st-deck__monitor-label mono">
              {primaryVideo ? `01 / ${primaryFormat}` : "SHOWREEL / 4K"}
            </span>
            <span className="st-deck__live mono">
              <em />
              {primaryDuration || "READY"}
            </span>
          </div>

          <div className="st-deck__screen">
            {primaryVideo ? (
              <AutoVideo
                key={primaryVideo.id}
                video={primaryVideo}
                priority={1000}
                threshold={0.15}
                eager
                hideErrorBadge
                showPlayAffordance
              />
            ) : (
              <div className="st-deck__standby">
                <span className="mono">BIG DAY STUDIO</span>
                <strong>Stories crafted frame by frame.</strong>
              </div>
            )}
            <div className="st-deck__sheen" aria-hidden="true" />
          </div>
        </div>

        {/* Secondary floating vertical reel in studio smartphone bezel */}
        {companionVideo && (
          <motion.div
            className="st-deck__companion"
            initial={reduce ? false : { opacity: 0, y: 28, x: -16 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            transition={{ duration: 0.95, ease: EASE, delay: 0.32 }}
          >
            <Link
              to={`/work/${companionVideo.id}`}
              className="st-phone-card"
              aria-label={`View vertical project: ${titleOf(companionVideo)}`}
            >
              <span className="st-phone-card__speaker" aria-hidden="true" />
              <span className="st-phone-card__screen">
                <AutoVideo
                  key={companionVideo.id}
                  video={companionVideo}
                  priority={900}
                  threshold={0.15}
                  eager
                  hideErrorBadge
                  showPlayAffordance={false}
                />
              </span>
              <span className="st-phone-card__meta">
                <small className="mono">9:16 REEL</small>
                <strong>{companionVideo.client || titleOf(companionVideo)}</strong>
              </span>
            </Link>
          </motion.div>
        )}

        {/* Floating featured caption plate */}
        {primaryVideo && (
          <motion.div
            className="st-deck__caption"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.42 }}
          >
            <Link
              to={`/work/${primaryVideo.id}`}
              className="st-deck__caption-link"
            >
              <span>
                <small className="mono">Featured Film</small>
                <strong>{titleOf(primaryVideo)}</strong>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

/* Single showcase card honoring native aspect ratio and optional studio frame. */
function ShowcaseItem({ video, index, variant = "plate", priority = 20 }) {
  const ratioCss = getAspectCss(video);
  const meta = [
    String(index + 1).padStart(2, "0"),
    video.category,
    formatDuration(video.duration),
  ]
    .filter(Boolean)
    .join(" · ");

  const isPhone = variant === "phone";
  const isMonitor = variant === "monitor";

  return (
    <SectionErrorBoundary
      name={`showcase-item-${video?.id || index}`}
      label="Preview unavailable"
      message={titleOf(video)}
    >
      <motion.article
        className={`st-work-card st-work-card--${variant}`}
        variants={rise}
        {...inView}
      >
      <Tilt className="st-work-card__tilt" strength={isPhone ? 10 : 6}>
        <Link to={`/work/${video.id}`} className="st-work-card__link">
          <div
            className={`st-device ${isPhone ? "st-device--phone" : isMonitor ? "st-device--monitor" : "st-device--plate"}`}
          >
            {isPhone && <span className="st-device__speaker" aria-hidden="true" />}
            {isMonitor && (
              <span className="st-device__bar" aria-hidden="true">
                <i />
                <i />
                <i />
                <span className="mono">{describeFormat(video)}</span>
              </span>
            )}
            <span className="st-frame" style={{ aspectRatio: ratioCss }}>
              <AutoVideo
                video={video}
                priority={priority}
                threshold={0.22}
                hideErrorBadge
              />
            </span>
          </div>

          <div className="st-work-card__meta">
            <div>
              <small className="mono">{meta}</small>
              <strong>{titleOf(video)}</strong>
            </div>
            <span className="st-work-card__arrow" aria-hidden="true">
              <ArrowUpRight size={16} />
            </span>
          </div>
        </Link>
      </Tilt>
    </motion.article>
    </SectionErrorBoundary>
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
  const stageLift = useTransform(scrollY, [0, 800], [0, -48]);
  const copyLift = useTransform(scrollY, [0, 700], [0, -28]);

  const loadVideos = useCallback(() => {
    let active = true;
    setStatus("loading");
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

  useEffect(() => {
    const cleanup = loadVideos();
    const unsubscribe = subscribeVideoMetadataCache((items) => {
      if (Array.isArray(items) && items.length > 0) {
        setVideos(selectPublicVideos(items, "home"));
        setStatus("ready");
      }
    });
    return () => {
      cleanup?.();
      unsubscribe();
    };
  }, [loadVideos]);

  const library = useMemo(() => sortProjects(videos, "featured"), [videos]);
  const placed = useMemo(
    () => resolvePlacedVideo(library, placements, "homeHero", "home"),
    [library, placements]
  );
  const selected = useMemo(
    () => resolveShowcaseVideos(library, placements, 6),
    [library, placements]
  );

  const heroPrimary = useMemo(() => {
    return (
      [placed, ...library].find(
        (v) => v && getOrientation(v) === "landscape"
      ) ||
      placed ||
      library[0] ||
      null
    );
  }, [library, placed]);

  const heroCompanion = useMemo(() => {
    return (
      library.find(
        (v) =>
          v &&
          v.id !== heroPrimary?.id &&
          getOrientation(v) === "portrait"
      ) || null
    );
  }, [heroPrimary?.id, library]);

  const showcaseRows = useMemo(() => buildShowcaseRows(selected), [selected]);

  let runningIndex = 0;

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

        {/* ============================= 3D CINEMATIC HERO ============================= */}
        <section
          className="st-hero"
          data-theme="light"
          aria-labelledby="st-title"
        >
          <div className="st-hero__backdrop" aria-hidden="true">
            <div className="st-hero__grid-plane" />
            <div className="st-hero__glow" />
          </div>

          <motion.div
            className="st-hero__copy-wrap"
            style={{ y: reduce ? 0 : copyLift }}
          >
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
                <span className="st-mask">
                  <motion.span variants={heroLine}>
                    Complex ideas deserve
                  </motion.span>
                </span>
                <span className="st-mask">
                  <motion.span variants={heroLine}>
                    <em>clear communication.</em>
                  </motion.span>
                </span>
              </h1>
              <motion.p className="st-copy__lead" variants={rise}>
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

          <motion.div
            className="st-hero__stage-wrap"
            style={{ y: reduce ? 0 : stageLift }}
          >
            <SectionErrorBoundary
              name="home-hero-stage"
              label="Preview deck unavailable"
              message="The hero preview could not load right now. You can still browse all work below."
            >
              <HeroCinemaStage
                primaryVideo={heroPrimary}
                companionVideo={heroCompanion}
              />
            </SectionErrorBoundary>
          </motion.div>

          <motion.a
            href="#work"
            className="st-scroll"
            aria-label="Scroll to the work"
            animate={reduce ? undefined : { y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          >
            <ArrowDown size={17} />
          </motion.a>
        </section>

        {/* ============================= MARQUEE TAPE ============================= */}
        <div className="st-tape" aria-hidden="true">
          <motion.div
            animate={reduce ? undefined : { x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, ease: "linear", duration: 26 }}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>Strategy ✳ Design ✳ Storytelling ✳</span>
            ))}
          </motion.div>
        </div>

        {/* ============================= EDITORIAL WORK SHOWCASE ============================= */}
        <section
          className="st-section"
          id="work"
          data-theme="light"
          aria-labelledby="st-work"
        >
          <div className="st-section__head">
            <Heading id="st-work" kicker="Selected Work">
              Stories crafted <em>frame by frame.</em>
            </Heading>
            <Link to="/work" className="vf-link">
              View All Work <ArrowUpRight size={15} />
            </Link>
          </div>

          <SectionErrorBoundary
            name="home-showcase"
            label="Showcase temporarily unavailable"
            message="Selected projects could not be displayed right now."
            onRetry={loadVideos}
          >
            {status === "loading" && (
              <div className="st-showcase-skeleton" role="status" aria-live="polite">
                <div className="st-showcase-skeleton__wide vf-skeleton" />
                <div className="st-showcase-skeleton__pair">
                  <div className="vf-skeleton" />
                  <div className="vf-skeleton" />
                </div>
                <span className="sr-only">Loading selected work…</span>
              </div>
            )}

            {status === "error" && (
              <div className="st-section-fallback" role="status">
                <p className="st-section-fallback__label mono">
                  Showcase temporarily unavailable
                </p>
                <p className="st-section-fallback__copy">
                  We couldn’t load the latest films right now. Please try again.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={loadVideos}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}

            {status === "ready" && selected.length === 0 && (
              <div className="st-section-fallback">
                <p className="st-section-fallback__label mono">Archive</p>
                <p className="st-section-fallback__copy">
                  New work is on the way.
                </p>
              </div>
            )}

            {status === "ready" && showcaseRows.length > 0 && (
              <div className="st-editorial-showcase">
                {showcaseRows.map((row, rowIndex) => {
                  const rowKey = `${row.type}-${row.items.map((v) => v.id).join("-")}`;

                  if (row.type === "feature-landscape") {
                    const video = row.items[0];
                    const idx = runningIndex++;
                    return (
                      <div key={rowKey} className="st-row st-row--feature">
                        <ShowcaseItem
                          video={video}
                          index={idx}
                          variant="monitor"
                          priority={80 - rowIndex * 5}
                        />
                      </div>
                    );
                  }

                  if (row.type === "pair-landscape") {
                    return (
                      <div key={rowKey} className="st-row st-row--pair-landscape">
                        {row.items.map((video) => {
                          const idx = runningIndex++;
                          return (
                            <ShowcaseItem
                              key={video.id}
                              video={video}
                              index={idx}
                              variant="plate"
                              priority={70 - rowIndex * 5}
                            />
                          );
                        })}
                      </div>
                    );
                  }

                  if (row.type === "pair-mixed") {
                    const [landscape, portrait] = row.items;
                    const lIdx = runningIndex++;
                    const pIdx = runningIndex++;
                    return (
                      <div
                        key={rowKey}
                        className={`st-row st-row--pair-mixed${row.reverse ? " is-reverse" : ""}`}
                      >
                        <ShowcaseItem
                          video={landscape}
                          index={lIdx}
                          variant="plate"
                          priority={75 - rowIndex * 5}
                        />
                        <ShowcaseItem
                          video={portrait}
                          index={pIdx}
                          variant="phone"
                          priority={74 - rowIndex * 5}
                        />
                      </div>
                    );
                  }

                  if (row.type === "duo-portrait") {
                    return (
                      <div key={rowKey} className="st-row st-row--duo-portrait">
                        {row.items.map((video) => {
                          const idx = runningIndex++;
                          return (
                            <ShowcaseItem
                              key={video.id}
                              video={video}
                              index={idx}
                              variant="phone"
                              priority={65 - rowIndex * 5}
                            />
                          );
                        })}
                      </div>
                    );
                  }

                  if (row.type === "trio-portrait") {
                    return (
                      <div key={rowKey} className="st-row st-row--trio-portrait">
                        {row.items.map((video) => {
                          const idx = runningIndex++;
                          return (
                            <ShowcaseItem
                              key={video.id}
                              video={video}
                              index={idx}
                              variant="phone"
                              priority={60 - rowIndex * 5}
                            />
                          );
                        })}
                      </div>
                    );
                  }

                  // feature-with-note: prevents a single trailing portrait from sitting orphaned
                  const video = row.items[0];
                  const idx = runningIndex++;
                  return (
                    <div key={rowKey} className="st-row st-row--portrait-note">
                      <ShowcaseItem
                        video={video}
                        index={idx}
                        variant="phone"
                        priority={60 - rowIndex * 5}
                      />
                      <motion.aside
                        className="st-archive-note"
                        variants={rise}
                        {...inView}
                      >
                        <p className="vf-kicker">Full Archive</p>
                        <h3>More films, cut-downs &amp; campaigns.</h3>
                        <p>
                          Explore our complete catalogue of commercial edits,
                          social-first reels, motion explainers and finishing work.
                        </p>
                        <Link to="/work" className="btn btn-primary">
                          Explore All Work <ArrowUpRight size={16} />
                        </Link>
                      </motion.aside>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionErrorBoundary>
        </section>

        {/* ============================= SERVICES ============================= */}
        <section className="st-section" aria-labelledby="st-clarity">
          <Heading id="st-clarity" kicker="How We Create Clarity">
            Every great project begins with <em>understanding.</em>
          </Heading>
          <motion.div className="st-grid" variants={group} {...inView}>
            {SERVICES.map(([name, text, slug]) => (
              <motion.div key={slug} variants={rise}>
                <Tilt className="st-panel" strength={6}>
                  <h3>{name}</h3>
                  <p>{text}</p>
                  <Link to={`/services#${slug}`} className="vf-link">
                    Learn More <ArrowUpRight size={15} />
                  </Link>
                </Tilt>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ============================= PROCESS ============================= */}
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

        {/* ============================= STATS ============================= */}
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

        {/* ============================= CLOSING CTA ============================= */}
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
