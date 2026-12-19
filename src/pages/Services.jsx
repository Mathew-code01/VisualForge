
// src/pages/Services.jsx
// src/pages/Services.jsx

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Sparkles,
  Compass,
  Palette,
  Film,
  Layers,
  Plus,
  Minus,
} from "lucide-react";

import SmartVideo from "../components/SmartVideo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";

import "../styles/pages/services.css";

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

const CAPABILITIES = [
  {
    id: "commercial-editing",
    number: "01",
    title: "Commercial editing",
    icon: Film,
    description: "Shape production footage into a focused campaign film with a clear pace and visual point of view.",
    bullets: ["Narrative edit", "Picture finishing", "Master delivery"],
    diagram: ["Brief", "Selects", "Edit", "Finish"],
  },
  {
    id: "social-content",
    number: "02",
    title: "Short-form content",
    icon: Sparkles,
    description: "Adapt the story into concise social edits, with framing and pacing considered for each placement.",
    bullets: ["Vertical edits", "Cut-downs", "Platform formats"],
    diagram: ["Source", "Hook", "Cut-down", "Export"],
  },
  {
    id: "motion-graphics",
    number: "03",
    title: "Motion & graphics",
    icon: Layers,
    description: "Use titles and graphic movement to clarify information and support the rhythm of the edit.",
    bullets: ["Titles", "Transitions", "Graphic overlays"],
    diagram: ["Message", "Type", "Movement", "Picture"],
  },
  {
    id: "colour-finishing",
    number: "04",
    title: "Colour & finishing",
    icon: Palette,
    description: "Bring the image and sound together in a considered final pass, matched to the project’s delivery needs.",
    bullets: ["Colour grade", "Sound polish", "Mastering"],
    diagram: ["Balance", "Grade", "Mix", "Master"],
  },
];

const METHOD_STEPS = [
  { number: "01", title: "Brief", icon: Search, text: "Align on audience, objective, footage and deliverables." },
  { number: "02", title: "Shape", icon: Compass, text: "Set the story, select the material and agree an edit direction." },
  { number: "03", title: "Edit", icon: Film, text: "Build the cut, then review and refine against the brief." },
  { number: "04", title: "Finish", icon: Palette, text: "Prepare the approved masters in the agreed formats." },
];

const DELIVERABLES = [
  { label: "Commercial films", icon: Film },
  { label: "Social cut-downs", icon: Sparkles },
  { label: "Motion titles", icon: Layers },
  { label: "Colour finishing", icon: Palette },
  { label: "Sound polish", icon: Compass },
];

const COMPARISON_ROWS = [
  { before: "Loose footage", after: "A shaped narrative" },
  { before: "One master", after: "Agreed channel versions" },
  { before: "Unbalanced picture and sound", after: "A considered final pass" },
  { before: "Unclear export specs", after: "Delivery matched to the brief" },
];

const FAQS = [
  {
    question: "What kinds of video work do you take on?",
    answer: "The focus is commercial editing, short-form content, motion-led titles, and colour and sound finishing.",
  },
  {
    question: "Can you edit footage our team has already filmed?",
    answer: "Yes. We can shape supplied footage into a finished edit, with the brief, source media, and delivery requirements agreed up front.",
  },
  {
    question: "Can one edit be delivered in several formats?",
    answer: "Yes. We can plan approved cut-downs and aspect ratios for the channels included in the project brief.",
  },
  {
    question: "Can you add motion graphics?",
    answer: "Titles and graphic treatments can be incorporated when they support the story and are part of the agreed scope.",
  },
  {
    question: "What do you need to get started?",
    answer: "A short brief, the intended audience and objective, available footage, references, and the formats you need are a useful starting point.",
  },
  {
    question: "How do we start a project?",
    answer: "Use the contact page to share the project outline and preferred next step. The enquiry form currently prepares an email draft rather than sending it automatically.",
  },
];

function sortNewestFirst(items) {
  return [...items].sort((a, b) => {
    const aTime = a?.createdAt?.seconds ?? Number(a?.year ?? 0);
    const bTime = b?.createdAt?.seconds ?? Number(b?.year ?? 0);
    return bTime - aTime;
  });
}

function useSectionVideos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await getVideos();
        if (!controller.signal.aborted) {
          setVideos(selectPublicVideos(result, "services"));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Services video load failed:", error);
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

  return {
    loading,
    heroProject: ordered[0] || null,
    ctaProject: ordered[1] || ordered[0] || null,
  };
}

export default function Services() {
  const shouldReduceMotion = useReducedMotion();
  const { loading, heroProject, ctaProject } = useSectionVideos();
  const [openFaq, setOpenFaq] = useState(0);

  const viewport = { once: true, margin: "-100px" };
  const motionProps = shouldReduceMotion
    ? {}
    : { initial: "hidden", whileInView: "show", viewport };

  return (
    <main className="services-page">
      {/* ============================================================
          1 â€” HERO (dark)
      ============================================================ */}

      <section className="services-hero theme-dark" data-theme="dark">
        {!loading && (
          <div className="services-hero__media">
            <SmartVideo project={heroProject} className="services-hero__video" />
            <div className="services-hero__overlay" />
          </div>
        )}

        <div className="services-hero__glow" aria-hidden="true" />

        <div className="container services-hero__inner">
          <motion.div
            variants={stagger}
            initial={shouldReduceMotion ? false : "hidden"}
            animate={shouldReduceMotion ? undefined : "show"}
          >
            <motion.span className="eyebrow" variants={staggerItem}>
              Services
            </motion.span>

            <motion.h1 className="services-hero__title" variants={staggerItem}>
              Editing for stories
              <br />
              that <span className="gradient-text">stay with you.</span>
            </motion.h1>

            <motion.p className="services-hero__text" variants={staggerItem}>
              Commercial films, short-form content and considered post-production
              for brands and teams with a story to tell.
            </motion.p>

            <motion.div variants={staggerItem}>
              <Link to="/contact" className="btn btn-primary btn-lg">
                Start a Project
                <ArrowRight size={16} strokeWidth={2} />
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            className="services-hero__labels"
            variants={shouldReduceMotion ? undefined : stagger}
            initial={shouldReduceMotion ? false : "hidden"}
            animate={shouldReduceMotion ? undefined : "show"}
          >
            {["Commercial", "Short-form", "Motion", "Finishing"].map((label, i) => (
              <motion.span
                key={label}
                className="services-hero__label glass animate-float"
                style={{ animationDelay: `${i * 0.4}s` }}
                variants={staggerItem}
              >
                {label}
              </motion.span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          2 â€” THE PROBLEM (light)
      ============================================================ */}

      <section className="section services-problem theme-light" data-theme="light">
        <div className="container services-problem__inner">
          <motion.h2 className="services-problem__title" variants={fadeUp} {...motionProps}>
            Footage becomes a story
            <br />
            through the edit.
          </motion.h2>

          <motion.div className="services-problem__flow" variants={stagger} {...motionProps}>
            {["Footage", "Story", "Finished film"].map((step, index) => (
              <motion.div className="services-problem__step" key={step} variants={staggerItem}>
                <span className="services-problem__node">{step}</span>
                {index < 2 && <span className="services-problem__arrow" aria-hidden="true" />}
              </motion.div>
            ))}
          </motion.div>

          <motion.p className="services-problem__closing gradient-text" variants={fadeUp} {...motionProps}>
            Every cut serves the audience, the message and the moment.
          </motion.p>
        </div>
      </section>

      {/* ============================================================
          3 â€” CAPABILITIES (dark) â€” editorial alternating blocks
      ============================================================ */}

      <section className="section services-capabilities theme-dark" data-theme="dark">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Our Capabilities
          </motion.span>

          <div className="services-capabilities__list">
            {CAPABILITIES.map((service, index) => {
              const Icon = service.icon;
              const reversed = index % 2 !== 0;

              return (
                <motion.article
                  key={service.number}
                  id={service.id}
                  className={[
                    "services-capabilities__block",
                    reversed ? "services-capabilities__block--reverse" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  variants={fadeUp}
                  {...motionProps}
                >
                  <div className="services-capabilities__visual">
                    <span className="services-capabilities__visual-glow" aria-hidden="true" />

                    <div className="services-capabilities__diagram">
                      {service.diagram.map((node, i) => (
                        <div className="services-capabilities__diagram-row" key={node}>
                          <span className="services-capabilities__diagram-node">{node}</span>
                          {i < service.diagram.length - 1 && (
                            <span className="services-capabilities__diagram-line" aria-hidden="true" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="services-capabilities__content">
                    <span className="services-capabilities__number mono">{service.number}</span>

                    <span className="services-capabilities__icon">
                      <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                    </span>

                    <h3 className="services-capabilities__title">{service.title}</h3>
                    <p className="services-capabilities__text">{service.description}</p>

                    <ul className="services-capabilities__bullets">
                      {service.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>

                    <Link
                      to="/contact"
                      className="services-capabilities__link"
                    >
                      <span>Discuss {service.title}</span>
                      <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
                    </Link>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          4 â€” THE BIG DAY METHOD (light)
      ============================================================ */}

      <section className="section services-method theme-light" data-theme="light">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            How We Work
          </motion.span>

          <motion.div className="services-method__timeline" variants={stagger} {...motionProps}>
            <span className="services-method__line" aria-hidden="true" />

            {METHOD_STEPS.map((step) => {
              const Icon = step.icon;

              return (
                <motion.div className="services-method__step" key={step.number} variants={staggerItem}>
                  <span className="services-method__dot" aria-hidden="true">
                    <Icon size={17} strokeWidth={1.8} />
                  </span>
                  <span className="services-method__number mono">{step.number}</span>
                  <h3 className="services-method__title">{step.title}</h3>
                  <p className="services-method__text">{step.text}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          5 â€” WHAT YOU RECEIVE (dark)
      ============================================================ */}

      <section className="section services-deliverables theme-dark" data-theme="dark">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            What You Receive
          </motion.span>

          <motion.div className="services-deliverables__grid" variants={stagger} {...motionProps}>
            {DELIVERABLES.map((item) => {
              const Icon = item.icon;

              return (
                <motion.div className="services-deliverables__item" key={item.label} variants={staggerItem}>
                  <span className="services-deliverables__icon">
                    <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <span className="services-deliverables__label">{item.label}</span>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          6 â€” WHY BIG DAY (light)
      ============================================================ */}

      <section className="section services-why theme-light" data-theme="light">
        <div className="container">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            What the edit delivers
          </motion.span>

          <motion.div className="services-why__grid" variants={stagger} {...motionProps}>
            <motion.div className="services-why__column services-why__column--before" variants={staggerItem}>
              <span className="services-why__column-label">The starting material</span>
            </motion.div>

            <motion.div className="services-why__column services-why__column--after" variants={staggerItem}>
              <span className="services-why__column-label">The considered edit</span>
            </motion.div>
          </motion.div>

          <motion.div className="services-why__rows" variants={stagger} {...motionProps}>
            {COMPARISON_ROWS.map((row) => (
              <motion.div className="services-why__row" key={row.before} variants={staggerItem}>
                <span className="services-why__before">{row.before}</span>
                <ArrowRight size={16} strokeWidth={1.8} className="services-why__row-arrow" aria-hidden="true" />
                <span className="services-why__after gradient-text">{row.after}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          7 â€” FAQ (dark)
      ============================================================ */}

      <section className="section services-faq theme-dark" data-theme="dark">
        <div className="container container-narrow">
          <motion.span className="eyebrow" variants={fadeUp} {...motionProps}>
            Questions
          </motion.span>

          <motion.div className="services-faq__list" variants={stagger} {...motionProps}>
            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <motion.div
                  className={["services-faq__item", isOpen ? "is-open" : ""].filter(Boolean).join(" ")}
                  key={faq.question}
                  variants={staggerItem}
                >
                  <button
                    type="button"
                    className="services-faq__trigger"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    <span className="services-faq__icon" aria-hidden="true">
                      {isOpen ? <Minus size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}
                    </span>
                  </button>

                  <div className="services-faq__panel">
                    <p className="services-faq__answer">{faq.answer}</p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          8 â€” FINAL CTA (dark)
      ============================================================ */}

      <section className="services-cta theme-dark" data-theme="dark">
        {!loading && (
          <div className="services-cta__media">
            <SmartVideo project={ctaProject} className="services-cta__video" />
            <div className="services-cta__overlay" />
          </div>
        )}

        <motion.div className="container services-cta__inner" variants={stagger} {...motionProps}>
          <motion.h2 className="services-cta__title" variants={staggerItem}>
            Let&apos;s make your idea
            <br />
            impossible to misunderstand.
          </motion.h2>

          <motion.div variants={staggerItem}>
            <Link to="/contact" className="btn btn-primary btn-lg">
              Start a Project
              <ArrowRight size={16} strokeWidth={2} />
            </Link>
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}
