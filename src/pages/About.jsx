// src/pages/About.jsx

// src/pages/About.jsx
// src/pages/About.jsx
// src/pages/About.jsx
// src/pages/About.jsx

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  Layers,
  Sparkles,
  Compass,
  Users,
  Quote,
} from "lucide-react";

import SmartVideo from "../components/SmartVideo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";

import aflluxeLogo from "../assets/trusted/AFLLUXE-04.png";
import coloredBlackLogo from "../assets/trusted/Colored black.png";
import expetHubLogo from "../assets/trusted/Expet hub-05.png";
import newkrooLogo from "../assets/trusted/newkroo-logo-BBgxBlWa.png";
import ziboraLogo from "../assets/trusted/Zibora LOGO-02.png";
import zidexLogo from "../assets/trusted/zidex-logo-master.png";

import "../styles/pages/about.css";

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

const PILLARS = [
  {
    label: "Editorial focus",
    text: "Each cut should move the story forward.",
  },
  {
    label: "Visual hierarchy",
    text: "Design thinking helps the frame communicate clearly.",
  },
  {
    label: "Considered finish",
    text: "The final picture, sound and format serve the intended viewing context.",
  },
];

const VALUES = [
  { icon: Eye, title: "Clarity", text: "Keep the central idea easy to follow." },
  { icon: Layers, title: "Craft", text: "Give pacing, picture and sound equal attention." },
  { icon: Sparkles, title: "Curiosity", text: "Look for the strongest moments in the material." },
  { icon: Users, title: "Collaboration", text: "Use feedback to refine the cut against the brief." },
];

const THINKING_STEPS = [
  { number: "01", title: "Select", icon: Eye, text: "Find the moments that carry the story." },
  { number: "02", title: "Shape", icon: Layers, text: "Set structure, rhythm and visual direction." },
  { number: "03", title: "Edit", icon: Sparkles, text: "Build a cut and refine it through review." },
  { number: "04", title: "Finish", icon: Quote, text: "Prepare picture, sound and agreed deliverables." },
];

const TRUSTED_LOGOS = [
  { name: "AFL Luxe", src: aflluxeLogo },
  { name: "Colored Black", src: coloredBlackLogo },
  { name: "ExPet Hub", src: expetHubLogo },
  { name: "Newkroo", src: newkrooLogo },
  { name: "Zibora", src: ziboraLogo },
  { name: "Zidex", src: zidexLogo },
];

const MASONRY_SPANS = ["tall", "normal", "wide", "normal", "wide", "tall"];

function sortNewestFirst(items) {
  return [...items].sort((a, b) => {
    const aTime = a?.createdAt?.seconds ?? Number(a?.year ?? 0);
    const bTime = b?.createdAt?.seconds ?? Number(b?.year ?? 0);
    return bTime - aTime;
  });
}

export default function About() {
  const shouldReduceMotion = useReducedMotion();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await getVideos();
        if (!controller.signal.aborted) {
          setVideos(selectPublicVideos(result, "about"));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("About video load failed:", error);
          setVideos([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, []);

  const ordered = useMemo(() => sortNewestFirst(videos), [videos]);

  const heroProject = ordered[0] || null;
  const storyProject = ordered[1] || ordered[0] || null;
  const philosophyProject = ordered[2] || ordered[0] || null;
  const ctaProject = ordered[3] || ordered[0] || null;
  const cultureProjects = useMemo(() => ordered.slice(0, 6), [ordered]);

  const viewport = { once: true, margin: "-100px" };
  const motionProps = shouldReduceMotion
    ? {}
    : { initial: "hidden", whileInView: "show", viewport };

  return (
    <main className="about-page">
      {/* ============================================================
          1 â€” HERO (dark)
      ============================================================ */}

      <section className="about-hero theme-dark" data-theme="dark">
        {!loading && (
          <div className="about-hero__media">
            <SmartVideo project={heroProject} className="about-hero__video" />
            <div className="about-hero__overlay" />
          </div>
        )}

        <div className="about-hero__glow" aria-hidden="true" />

        <div className="container about-hero__inner">
          <motion.div
            variants={stagger}
            initial={shouldReduceMotion ? false : "hidden"}
            animate={shouldReduceMotion ? undefined : "show"}
          >
            <motion.span className="eyebrow" variants={staggerItem}>
              About
            </motion.span>

            <motion.h1 className="about-hero__title" variants={staggerItem}>
              Video, shaped with
              <br />
              a designer&apos;s <span className="gradient-text">eye.</span>
            </motion.h1>

            <motion.p className="about-hero__text" variants={staggerItem}>
              Big Day brings a design-led perspective to editorial video and post-production: clear hierarchy, considered pacing and thoughtful finishing.
            </motion.p>

            <motion.div className="about-hero__actions" variants={staggerItem}>
              <Link to="/work" className="btn btn-secondary btn-lg">
                Our Work
              </Link>

              <Link to="/contact" className="btn btn-primary btn-lg">
                Start a Project
                <ArrowRight size={16} strokeWidth={2} />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          2 â€” OUR STORY (light)
      ============================================================ */}

      <section className="section about-story theme-light" data-theme="light">
        <div className="container">
          <div className="about-story__grid">
            <motion.div className="about-story__media media-frame" variants={fadeUp} {...motionProps}>
              <SmartVideo project={storyProject} className="about-media" />
            </motion.div>

            <motion.div className="about-story__content" variants={stagger} {...motionProps}>
              <motion.span className="eyebrow" variants={staggerItem}>
                Our Story
              </motion.span>

              <motion.h2 className="about-story__title" variants={staggerItem}>
                Design thinking, applied to the edit.
              </motion.h2>

              <motion.p className="about-story__text" variants={staggerItem}>
                A path through graphic design and UX design led to video editing. That perspective continues in the work: clear visual hierarchy, considered pacing and a deliberate finish.
              </motion.p>
            </motion.div>
          </div>

          <motion.div className="about-story__pillars" variants={stagger} {...motionProps}>
            {PILLARS.map((pillar) => (
              <motion.div className="about-story__pillar" key={pillar.label} variants={staggerItem}>
                <span className="about-story__pillar-label">{pillar.label}</span>
                <p>{pillar.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          3 â€” OUR VALUES (dark)
      ============================================================ */}

      <section className="section about-values theme-dark" data-theme="dark">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Our Values
          </motion.span>

          <motion.div className="about-values__grid" variants={stagger} {...motionProps}>
            {VALUES.map((value) => {
              const Icon = value.icon;

              return (
                <motion.div
                  className="about-values__card glass"
                  key={value.title}
                  variants={staggerItem}
                  whileHover={shouldReduceMotion ? undefined : { y: -6 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <span className="about-values__icon">
                    <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <h3 className="about-values__title">{value.title}</h3>
                  <p className="about-values__text">{value.text}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          4 â€” BY THE NUMBERS (light)
      ============================================================ */}

      {/* ============================================================
          5 â€” OUR PHILOSOPHY (dark)
      ============================================================ */}

      <section className="section about-philosophy theme-dark" data-theme="dark">
        <div className="container">
          <div className="about-philosophy__grid">
            <motion.div className="about-philosophy__content" variants={stagger} {...motionProps}>
              <Quote size={32} strokeWidth={1.4} className="about-philosophy__icon" aria-hidden="true" />

              <motion.h2 className="about-philosophy__quote" variants={staggerItem}>
                We shape footage into focused films.
                <br />
                <span className="gradient-text">Story, rhythm and finish.</span>
              </motion.h2>
            </motion.div>

            <motion.div className="about-philosophy__media media-frame" variants={fadeUp} {...motionProps}>
              <SmartVideo project={philosophyProject} className="about-media" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============================================================
          6 â€” HOW WE THINK (light)
      ============================================================ */}

      <section className="section about-thinking theme-light" data-theme="light">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            How We Think
          </motion.span>

          <motion.div className="about-thinking__row" variants={stagger} {...motionProps}>
            <span className="about-thinking__line" aria-hidden="true" />

            {THINKING_STEPS.map((step) => {
              const Icon = step.icon;

              return (
                <motion.div className="about-thinking__step" key={step.number} variants={staggerItem}>
                  <span className="about-thinking__dot" aria-hidden="true">
                    <Icon size={17} strokeWidth={1.8} />
                  </span>
                  <span className="about-thinking__number mono">{step.number}</span>
                  <h3 className="about-thinking__title">{step.title}</h3>
                  <p className="about-thinking__text">{step.text}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          7 â€” STUDIO CULTURE (dark)
      ============================================================ */}

      <section className="section about-culture theme-dark" data-theme="dark">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Selected Work
          </motion.span>

          <motion.div className="about-culture__grid" variants={stagger} {...motionProps}>
            {cultureProjects.map((project, index) => (
              <motion.div
                key={`${project?.id || "culture"}-${index}`}
                className={`about-culture__cell about-culture__cell--${MASONRY_SPANS[index % MASONRY_SPANS.length]}`}
                variants={staggerItem}
              >
                <SmartVideo project={project} className="about-media" />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          8 â€” RECOGNITION (light)
      ============================================================ */}

      <section className="section about-recognition theme-light" data-theme="light">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Selected Brand Marks
          </motion.span>

          <div className="about-recognition__marquee">
            <div className="about-recognition__track">
              {[...TRUSTED_LOGOS, ...TRUSTED_LOGOS].map((logo, index) => (
                <div className="about-recognition__item" key={`${logo.name}-${index}`}>
                  <img src={logo.src} alt={logo.name} className="about-recognition__logo" loading="lazy" />
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ============================================================
          9 â€” FINAL CTA (dark)
      ============================================================ */}

      <section className="about-cta theme-dark" data-theme="dark">
        {!loading && (
          <div className="about-cta__media">
            <SmartVideo project={ctaProject} className="about-cta__video" />
            <div className="about-cta__overlay" />
          </div>
        )}

        <motion.div className="container about-cta__inner" variants={stagger} {...motionProps}>
          <motion.h2 className="about-cta__title" variants={staggerItem}>
            Let&apos;s create something people remember.
          </motion.h2>

          <motion.div className="about-cta__actions" variants={staggerItem}>
            <Link to="/contact" className="btn btn-primary btn-lg">
              Start a Project
              <ArrowRight size={16} strokeWidth={2} />
            </Link>

            <Link to="/work" className="btn btn-secondary btn-lg">
              View Our Work
            </Link>
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}
