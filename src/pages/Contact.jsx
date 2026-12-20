import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Mail,
} from "lucide-react";

import Seo from "../components/Seo";
import SmartVideo from "../components/SmartVideo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import useMediaPlacements, { resolvePlacedVideo } from "../hooks/useMediaPlacements.js";
import {
  buildMailtoFallback,
  submitContactEnquiry,
  validateContactForm,
} from "../services/contactService.js";
import { heroContainer, heroItem } from "../utils/motion.js";

import "../styles/pages/contact.css";

const SERVICE_OPTIONS = [
  {
    number: "01",
    title: "Commercial editing",
    text: "Campaign films shaped around a clear narrative.",
  },
  {
    number: "02",
    title: "Short-form content",
    text: "Focused cut-downs and vertical channel adaptations.",
  },
  {
    number: "03",
    title: "Motion & titles",
    text: "Titles and graphic movement integrated into the cut.",
  },
  {
    number: "04",
    title: "Colour & finishing",
    text: "Colour grading, sound polish, and master exports.",
  },
  {
    number: "05",
    title: "Existing footage edit",
    text: "Post-production built from material you already hold.",
  },
  {
    number: "06",
    title: "General enquiry",
    text: "Questions, collaborations, or scoping conversations.",
  },
];

const BUDGET_OPTIONS = [
  "Under $5k",
  "$5k – $15k",
  "$15k – $50k",
  "$50k+",
  "Not sure yet",
];

const TIMELINE_OPTIONS = ["ASAP", "1–3 months", "3–6 months", "Flexible"];

const FAQS = [
  {
    question: "What should I include in an enquiry?",
    answer:
      "Share the objective, audience, available footage, references, and the formats or deliverables you have in mind.",
  },
  {
    question: "Can you work from footage we already have?",
    answer:
      "Yes. Include a note about the source material and how it can be transferred or shared.",
  },
  {
    question: "Can a project include several social versions?",
    answer:
      "Yes. List the channels, aspect ratios, and cut-downs you need so they can be scoped alongside the main edit.",
  },
  {
    question: "What happens after I submit the form?",
    answer:
      "Your enquiry is validated and sent through our API. If automated email delivery is not configured on the host, the form gives you a prefilled email draft to send directly.",
  },
];

export default function Contact() {
  const [searchParams] = useSearchParams();
  const initialService = searchParams.get("service") || "";
  const initialProject = searchParams.get("project") || "";
  const placements = useMediaPlacements();
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    let active = true;
    getVideos()
      .then((items) => {
        if (active) setVideos(selectPublicVideos(items, "work"));
      })
      .catch((error) => console.error("Contact media load failed:", error));
    return () => { active = false; };
  }, []);

  const contactFilm = resolvePlacedVideo(videos, placements, "contactFeature", "contact");

  const [openFaq, setOpenFaq] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitState, setSubmitState] = useState({
    status: "idle", // idle | submitting | sent | unconfigured | error
    message: "",
  });

  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    projectType: initialService,
    budget: "",
    timeline: "",
    message: initialProject
      ? `Enquiring about a project similar to "${initialProject}".`
      : "",
    website: "", // honeypot
  });

  useEffect(() => {
    if (initialService) {
      setForm((prev) => ({ ...prev, projectType: initialService }));
    }
  }, [initialService]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSelectService = (title) => {
    setForm((prev) => ({ ...prev, projectType: title }));
    if (fieldErrors.projectType) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.projectType;
        return next;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateContactForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitState({
        status: "error",
        message: "Please review the highlighted fields before submitting.",
      });
      return;
    }

    setSubmitState({ status: "submitting", message: "" });

    try {
      const result = await submitContactEnquiry({
        name: form.name,
        company: form.company,
        email: form.email,
        phone: form.phone,
        projectType: form.projectType,
        budget: form.budget,
        timeline: form.timeline,
        message: form.message,
        website: form.website,
      });

      if (result.ok) {
        setSubmitState({
          status: "sent",
          message:
            result.message || "Your enquiry has been received by Big Day.",
        });
      } else if (result.unconfigured) {
        setSubmitState({
          status: "unconfigured",
          message: result.error,
        });
      } else {
        setSubmitState({
          status: "error",
          message: result.error,
        });
      }
    } catch {
      setSubmitState({
        status: "error",
        message:
          "Could not reach the enquiry server. You can send your brief directly by email below.",
      });
    }
  };

  const resetForm = () => {
    setForm({
      name: "",
      company: "",
      email: "",
      phone: "",
      projectType: "",
      budget: "",
      timeline: "",
      message: "",
      website: "",
    });
    setFieldErrors({});
    setSubmitState({ status: "idle", message: "" });
  };

  const mailtoHref = buildMailtoFallback(form);

  return (
    <div className="contact-page">
      <Seo
        title="Contact — Big Day"
        description="Share a video project brief or editing enquiry with Big Day."
      />

      {/* ============================================================
          1. HERO (Dark)
      ============================================================ */}
      <header className="contact-hero" data-theme="dark">
        <div className="contact-hero__media" aria-hidden="true">
          {contactFilm ? (
            <SmartVideo project={contactFilm} threshold={0.08} rootMargin="120px" />
          ) : null}
        </div>
        <div className="contact-hero__inner">
          <motion.div
            variants={heroContainer}
            initial="hidden"
            animate="show"
            className="contact-hero__copy"
          >
            <motion.p className="contact-eyebrow" variants={heroItem}>
              <span aria-hidden="true" /> Start a conversation
            </motion.p>
            <motion.h1 variants={heroItem}>
              Let&apos;s find the
              <br />
              <em>right cut.</em>
            </motion.h1>
            <motion.div className="contact-hero__bottom" variants={heroItem}>
              <p>
                Tell us about your film, footage, timeline, and intended
                deliverables. We&apos;ll respond with clear next steps.
              </p>
              <span className="contact-index mono">CONTACT / BRIEF</span>
            </motion.div>
          </motion.div>

          <div className="contact-hero__meta">
            <a href="mailto:hello@bigday.com" className="contact-direct-link">
              <Mail size={15} aria-hidden="true" />
              <span>hello@bigday.com</span>
            </a>
            <span className="mono">Remote &amp; studio collaboration</span>
          </div>
        </div>
      </header>

      {/* ============================================================
          2. PROJECT SCOPE SELECTOR + FORM (Light)
      ============================================================ */}
      <section id="contact-form" className="contact-workspace" data-theme="light">
        <div className="contact-workspace__shell">
          <div className="contact-scope">
            <p className="eyebrow">01 / Scope</p>
            <h2>
              What are we <em>shaping?</em>
            </h2>

            <div className="contact-scope__grid" role="group" aria-label="Project focus options">
              {SERVICE_OPTIONS.map((service) => {
                const selected = form.projectType === service.title;
                return (
                  <button
                    key={service.number}
                    type="button"
                    className={`contact-scope__card ${selected ? "is-selected" : ""}`}
                    aria-pressed={selected}
                    onClick={() => handleSelectService(service.title)}
                  >
                    <div className="contact-scope__top">
                      <span className="mono">{service.number}</span>
                      {selected && <Check size={15} aria-hidden="true" />}
                    </div>
                    <strong>{service.title}</strong>
                    <span>{service.text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="contact-form-panel">
            <p className="eyebrow">02 / Brief</p>
            <h2>Project details</h2>

            {submitState.status === "sent" ? (
              <div className="contact-outcome contact-outcome--success" role="status">
                <span className="contact-outcome__icon" aria-hidden="true">
                  <Check size={20} />
                </span>
                <h3>Enquiry received.</h3>
                <p>{submitState.message}</p>
                <div className="contact-outcome__actions">
                  <button type="button" className="btn btn-secondary" onClick={resetForm}>
                    Send another brief
                  </button>
                  <Link to="/work" className="vf-link">
                    Explore work <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <form
                className="contact-form"
                onSubmit={handleSubmit}
                noValidate
                aria-busy={submitState.status === "submitting"}
              >
                {/* Honeypot field */}
                <div className="contact-honeypot" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={handleChange("website")}
                  />
                </div>

                <div className="contact-form__row">
                  <div className="contact-input">
                    <label htmlFor="contact-name">
                      Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={form.name}
                      onChange={handleChange("name")}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? "err-name" : undefined}
                      placeholder="Alex Morgan"
                    />
                    {fieldErrors.name && (
                      <p className="contact-field-error" id="err-name" role="alert">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  <div className="contact-input">
                    <label htmlFor="contact-email">
                      Email Address <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={form.email}
                      onChange={handleChange("email")}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "err-email" : undefined}
                      placeholder="alex@company.com"
                    />
                    {fieldErrors.email && (
                      <p className="contact-field-error" id="err-email" role="alert">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="contact-form__row">
                  <div className="contact-input">
                    <label htmlFor="contact-company">Company / Studio</label>
                    <input
                      id="contact-company"
                      name="company"
                      type="text"
                      autoComplete="organization"
                      value={form.company}
                      onChange={handleChange("company")}
                      placeholder="Optional"
                    />
                  </div>

                  <div className="contact-input">
                    <label htmlFor="contact-phone">Phone</label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={handleChange("phone")}
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <div className="contact-form__row">
                  <div className="contact-input">
                    <label htmlFor="contact-projectType">
                      Project Focus <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id="contact-projectType"
                      name="projectType"
                      required
                      value={form.projectType}
                      onChange={handleChange("projectType")}
                      aria-invalid={Boolean(fieldErrors.projectType)}
                      aria-describedby={
                        fieldErrors.projectType ? "err-projectType" : undefined
                      }
                    >
                      <option value="">Select a focus</option>
                      {SERVICE_OPTIONS.map((option) => (
                        <option key={option.title} value={option.title}>
                          {option.title}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.projectType && (
                      <p
                        className="contact-field-error"
                        id="err-projectType"
                        role="alert"
                      >
                        {fieldErrors.projectType}
                      </p>
                    )}
                  </div>

                  <div className="contact-input">
                    <label htmlFor="contact-budget">Budget Range</label>
                    <select
                      id="contact-budget"
                      name="budget"
                      value={form.budget}
                      onChange={handleChange("budget")}
                    >
                      <option value="">Select range (optional)</option>
                      {BUDGET_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="contact-input">
                  <label htmlFor="contact-timeline">Timeline</label>
                  <select
                    id="contact-timeline"
                    name="timeline"
                    value={form.timeline}
                    onChange={handleChange("timeline")}
                  >
                    <option value="">Select timeline (optional)</option>
                    {TIMELINE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="contact-input">
                  <label htmlFor="contact-message">
                    Project Outline <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    value={form.message}
                    onChange={handleChange("message")}
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? "err-message" : undefined}
                    placeholder="Share the story goal, footage status, target channels, and key dates."
                  />
                  {fieldErrors.message && (
                    <p className="contact-field-error" id="err-message" role="alert">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                {(submitState.status === "error" ||
                  submitState.status === "unconfigured") && (
                  <div className="contact-alert" role="alert">
                    <div className="contact-alert__head">
                      <AlertCircle size={17} aria-hidden="true" />
                      <strong>
                        {submitState.status === "unconfigured"
                          ? "Automated email delivery is not configured yet"
                          : "Submission could not be completed"}
                      </strong>
                    </div>
                    <p>{submitState.message}</p>
                    <a className="btn btn-secondary" href={mailtoHref}>
                      <Mail size={15} aria-hidden="true" />
                      Open prefilled email to hello@bigday.com
                    </a>
                  </div>
                )}

                <div className="contact-form__footer">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={submitState.status === "submitting"}
                  >
                    {submitState.status === "submitting"
                      ? "Sending Enquiry…"
                      : "Send Enquiry"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <span className="contact-form__note">
                    Or email{" "}
                    <a href="mailto:hello@bigday.com">hello@bigday.com</a>{" "}
                    directly.
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================
          3. FAQ (Dark)
      ============================================================ */}
      <section className="contact-faq" data-theme="dark" aria-labelledby="faq-heading">
        <div className="contact-faq__shell">
          <div className="contact-faq__intro">
            <p className="contact-eyebrow">
              <span aria-hidden="true" /> Questions
            </p>
            <h2 id="faq-heading">
              Before we <em>begin.</em>
            </h2>
          </div>

          <div className="contact-faq__list">
            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  className={`contact-faq__item ${isOpen ? "is-open" : ""}`}
                  key={faq.question}
                >
                  <button
                    type="button"
                    className="contact-faq__trigger"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    id={`faq-trigger-${index}`}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={17}
                      className="contact-faq__icon"
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    className="contact-faq__panel"
                    id={`faq-panel-${index}`}
                    role="region"
                    aria-labelledby={`faq-trigger-${index}`}
                    hidden={!isOpen}
                  >
                    <p>{faq.answer}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
