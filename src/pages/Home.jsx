// src/pages/Home.jsx

// src/pages/Home.jsx

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Clapperboard,
  Film,
  Palette,
  Sparkles,
  Layers,
  Youtube,
  Search,
  ClipboardList,
  Scissors,
  PackageCheck,
} from "lucide-react";

import HomeHero from "../components/home/HomeHero";
import FeaturedWork from "../components/home/FeaturedWork";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import TrustedBy from "../components/home/TrustedBy"
import ServicesOverview from "../components/home/ServicesOverview"
import CraftSection from "../components/home/CraftSection";
import HomeCTA from "../components/home/HomeCTA";
import "../styles/pages/home.css";
import SmartVideo from "../components/SmartVideo";

const EASE = [0.16, 1, 0.3, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 36 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const staggerItem = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

const SERVICES = [
  { number: "01", title: "Commercial video editing", icon: Clapperboard },
  { number: "02", title: "Wedding films", icon: Film },
  { number: "03", title: "Social media content", icon: Sparkles },
  { number: "04", title: "Motion graphics", icon: Layers },
  { number: "05", title: "Color grading", icon: Palette },
  { number: "06", title: "YouTube editing", icon: Youtube },
];

const PROCESS_STEPS = [
  { number: "01", title: "Discover", icon: Search, text: "We learn your story and goals." },
  { number: "02", title: "Plan", icon: ClipboardList, text: "We map the edit before we cut." },
  { number: "03", title: "Edit", icon: Scissors, text: "We shape footage into film." },
  { number: "04", title: "Deliver", icon: PackageCheck, text: "We ship, polished and on time." },
];

const WHY_POINTS = [
  "Senior editors on every project",
  "Fixed scope, fixed price",
  "Cinema-grade color and sound",
];

function sortNewestFirst(items) {
  return [...items].sort((a, b) => {
    const aTime = a?.createdAt?.seconds ?? Number(a?.year ?? 0);
    const bTime = b?.createdAt?.seconds ?? Number(b?.year ?? 0);
    return bTime - aTime;
  });
}

export default function Home() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await getVideos();
        if (!controller.signal.aborted) {
          setVideos(selectPublicVideos(result, "home"));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Home video load failed:", error);
          setVideos([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => controller.abort();
  }, []);

  const ordered = useMemo(() => sortNewestFirst(videos), [videos]);

  const heroProject = ordered[0] || null;
  const showreelProjects = ordered.slice(0, 3);
  const beforeProject = ordered[3] || ordered[0] || null;
  const afterProject = ordered[0] || null;
  const aboutProject = ordered[1] || ordered[0] || null;
  const ctaProject = ordered[2] || ordered[0] || null;

  const viewport = { once: true, margin: "-100px" };
  const motionProps = shouldReduceMotion
    ? {}
    : { initial: "hidden", whileInView: "show", viewport };

  return (
    <main className="home">
      {/* ============================================================
          1 â€” CINEMATIC HERO (dark, video)
      ============================================================ */}

      <HomeHero heroProject={heroProject} loading={loading} />

      <TrustedBy />
      {/* ============================================================
          2 â€” SHOWREEL / FEATURED WORK (dark)
      ============================================================ */}

      <FeaturedWork

projects={showreelProjects}

loading={loading}

shouldReduceMotion={shouldReduceMotion}

/>

      {/* ============================================================
          3 â€” SERVICES (dark)
      ============================================================ */}

      <ServicesOverview
    shouldReduceMotion={shouldReduceMotion}
/>

      {/* ============================================================
5 â€” THE CRAFT (light)
============================================================ */}

<CraftSection

beforeProject={beforeProject}

afterProject={afterProject}

shouldReduceMotion={shouldReduceMotion}

/>

      {/* ============================================================
          5 â€” PROCESS (light)
      ============================================================ */}

      <section className="section home-process theme-light" data-theme="light">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Our Process
          </motion.span>

          <motion.div className="home-process__timeline" variants={stagger} {...motionProps}>
            <span className="home-process__line" aria-hidden="true" />

            {PROCESS_STEPS.map((step) => {
              const Icon = step.icon;

              return (
                <motion.div className="home-process__step" key={step.number} variants={staggerItem}>
                  <span className="home-process__dot" aria-hidden="true">
                    <Icon size={16} strokeWidth={1.8} />
                  </span>
                  <span className="mono home-process__number">{step.number}</span>
                  <h3 className="home-process__title">{step.title}</h3>
                  <p className="home-process__text">{step.text}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          6 â€” ABOUT BIG DAY (dark, video)
      ============================================================ */}

      <section className="section home-about theme-dark" data-theme="dark">
        <div className="home-about__media">
          <SmartVideo project={aboutProject} className="home-about__video home-media" />
          <div className="home-about__overlay" />
        </div>

        <div className="container home-about__content">
          <motion.div variants={stagger} {...motionProps}>
            <motion.span className="eyebrow" variants={staggerItem}>
              About Big Day
            </motion.span>

            <motion.h2 className="home-about__title" variants={staggerItem}>
              We don&apos;t just edit footage. We build cinema.
            </motion.h2>

            <motion.p className="home-about__text" variants={staggerItem}>
              Every frame is graded, paced, and scored with intent â€” because
              the best stories deserve to be felt, not just watched.
            </motion.p>

            <motion.ul className="home-about__list" variants={stagger}>
              {WHY_POINTS.map((point) => (
                <motion.li key={point} variants={staggerItem}>
                  <Check size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{point}</span>
                </motion.li>
              ))}
            </motion.ul>
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          7 â€” CLIENT RESULTS (light)
      ============================================================ */}

      <section className="section home-stats theme-light" data-theme="light">
        <div className="container">
          <motion.div className="home-stats__grid" variants={stagger} {...motionProps}>
            {[
              { value: String(videos.length), label: "Published projects" },
              { value: "4K", label: "Delivery available" },
            ].map((stat) => (
              <motion.div className="home-stats__item" key={stat.label} variants={staggerItem}>
                <span className="home-stats__value gradient-text">{stat.value}</span>
                <span className="home-stats__label">{stat.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          8 â€” FINAL CTA (dark, video)
      ============================================================ */}

      <HomeCTA
  ctaProject={ctaProject}
  shouldReduceMotion={shouldReduceMotion}
/>
    </main>
  );
}
