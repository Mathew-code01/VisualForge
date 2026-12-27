import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { ArrowUp, ArrowUpRight, Check, Copy, Mail } from "lucide-react";

import LogoWordmark from "../../assets/BIG DAY LOGO-02.png";
import LogoMonogram from "../../assets/BIG DAY LOGO-04.png";
import useSiteContent from "../../hooks/useSiteContent.js";

import "../../styles/components/siteFooter.css";

/* ==========================================================================
   DATA
========================================================================== */

const companyLinks = [
  { label: "Home", path: "/" },
  { label: "Work", path: "/work" },
  { label: "Insights", path: "/insights" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

const capabilityLinks = [
  { label: "Commercial Editing", path: "/services#commercial-editing" },
  { label: "Short-form Content", path: "/services#social-content" },
  { label: "Motion & Titles", path: "/services#motion-graphics" },
  { label: "Colour & Finishing", path: "/services#colour-finishing" },
];

const WORDMARK = ["B", "I", "G", " ", "D", "A", "Y"];

/* ==========================================================================
   SMALL COMPONENTS
========================================================================== */

/** Letters roll up and are replaced by a copy, staggered left to right. */
function RollText({ text }) {
  return (
    <>
      <span className="bd-roll" aria-hidden="true">
        {Array.from(text).map((char, index) => (
          <span
            className="bd-roll__char"
            key={`${char}-${index}`}
            style={{ "--i": index }}
          >
            <span className="bd-roll__face">
              {char === " " ? "\u00A0" : char}
            </span>
            <span className="bd-roll__face bd-roll__face--alt">
              {char === " " ? "\u00A0" : char}
            </span>
          </span>
        ))}
      </span>
      <span className="bd-sr-only">{text}</span>
    </>
  );
}

/** Pulls its children toward a fine pointer. Off for touch and reduced motion. */
function Magnetic({ children, strength = 0.28, className = "" }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 220, damping: 16, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 220, damping: 16, mass: 0.5 });

  const onMove = (event) => {
    if (reduce || event.pointerType !== "mouse" || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    x.set((event.clientX - (box.left + box.width / 2)) * strength);
    y.set((event.clientY - (box.top + box.height / 2)) * strength);
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x: springX, y: springY }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </motion.div>
  );
}

/** Back-to-top button whose ring fills as you read down the page. */
function BackToTop({ onClick }) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.4,
  });

  return (
    <button
      type="button"
      className="bd-footer-top"
      onClick={onClick}
      aria-label="Back to top"
    >
      <span className="bd-footer-top__label">Back to top</span>
      <span className="bd-footer-top__icon" aria-hidden="true">
        <svg className="bd-footer-top__ring" viewBox="0 0 44 44">
          <circle className="bd-footer-top__track" cx="22" cy="22" r="20" />
          <motion.circle
            className="bd-footer-top__progress"
            cx="22"
            cy="22"
            r="20"
            style={{ pathLength: reduce ? scrollYProgress : smooth }}
          />
        </svg>
        <ArrowUp
          size={15}
          strokeWidth={2}
          className="bd-footer-top__arrow bd-footer-top__arrow--a"
        />
        <ArrowUp
          size={15}
          strokeWidth={2}
          className="bd-footer-top__arrow bd-footer-top__arrow--b"
        />
      </span>
    </button>
  );
}

/** Copies the studio email. Always keeps the mailto link as the dependable fallback. */
function CopyEmail({ email }) {
  const [state, setState] = useState("idle"); // idle | copied | failed
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  }, [email]);

  return (
    <div className="bd-footer-mail">
      <a href={`mailto:${email}`} className="bd-footer-mail__link">
        <Mail size={16} aria-hidden="true" />
        <span>{email}</span>
      </a>
      <button
        type="button"
        className={`bd-footer-mail__copy ${state === "copied" ? "is-copied" : ""}`}
        onClick={copy}
        aria-label={`Copy ${email} to clipboard`}
      >
        <span className="bd-footer-mail__icons" aria-hidden="true">
          <Copy
            size={14}
            className="bd-footer-mail__icon bd-footer-mail__icon--copy"
          />
          <Check
            size={14}
            className="bd-footer-mail__icon bd-footer-mail__icon--check"
          />
        </span>
        <span className="bd-footer-mail__text" aria-hidden="true">
          {state === "copied"
            ? "Copied"
            : state === "failed"
              ? "Use the link"
              : "Copy"}
        </span>
      </button>
      <span className="bd-sr-only" role="status" aria-live="polite">
        {state === "copied"
          ? "Email address copied to clipboard"
          : state === "failed"
            ? "Copy is not available in this browser"
            : ""}
      </span>
    </div>
  );
}

/* ==========================================================================
   FOOTER
========================================================================== */

function SiteFooter() {
  const content = useSiteContent();
  const reduce = useReducedMotion();
  const currentYear = new Date().getFullYear();

  const footerRef = useRef(null);
  const wordmarkRef = useRef(null);
  const letterRefs = useRef([]);
  const rafRef = useRef(0);

  // True while the footer is on screen. The entrance replays each time it is reached,
  // so it is always seen, even if the footer was briefly visible while the page loaded.
  const active = useInView(footerRef, { amount: 0.12 });

  const scrollToTop = () =>
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });

  /* Cursor light: a soft glow over the footer, a brighter one inside each wordmark letter.
     Values are written straight to CSS variables, so nothing re-renders while moving. */
  const onPointerMove = (event) => {
    if (reduce || event.pointerType !== "mouse") return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const footer = footerRef.current;
      if (footer) {
        const box = footer.getBoundingClientRect();
        footer.style.setProperty("--fx", `${clientX - box.left}px`);
        footer.style.setProperty("--fy", `${clientY - box.top}px`);
      }
      letterRefs.current.forEach((node) => {
        if (!node) return;
        const box = node.getBoundingClientRect();
        node.style.setProperty("--mx", `${clientX - box.left}px`);
        node.style.setProperty("--my", `${clientY - box.top}px`);
      });
    });
  };

  const onPointerLeave = () => {
    cancelAnimationFrame(rafRef.current);
    letterRefs.current.forEach((node) => {
      if (!node) return;
      node.style.setProperty("--mx", "-999px");
      node.style.setProperty("--my", "-999px");
    });
    footerRef.current?.style.setProperty("--fx", "-999px");
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const email = content.contact.email;
  const bookingEmail = content.contact.bookingEmail;
  const locationNote = content.contact.locationNote;

  const marqueeItems = capabilityLinks.map((item) => item.label);

  return (
    <footer
      ref={footerRef}
      className="bd-footer theme-dark"
      data-theme="dark"
      data-reveal={active ? "true" : "false"}
      data-active={active ? "true" : "false"}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <span className="bd-footer-orb bd-footer-orb--a" aria-hidden="true" />
      <span className="bd-footer-orb bd-footer-orb--b" aria-hidden="true" />
      <span className="bd-footer-glow" aria-hidden="true" />

      <div className="bd-footer-shell">
        {/* ------------------------------------------------ Hero */}
        <div className="bd-footer-hero">
          <div className="bd-footer-hero__copy">
            <NavLink
              to="/"
              className="bd-footer-brand"
              aria-label="Big Day — Home"
            >
              <img
                src={LogoMonogram}
                alt=""
                aria-hidden="true"
                className="bd-footer-monogram"
              />
              <img
                src={LogoWordmark}
                alt="Big Day"
                className="bd-footer-logo"
              />
            </NavLink>

            <h2 className="bd-footer-hero__statement">
              <span className="bd-footer-mask">
                <span className="bd-footer-line" style={{ "--i": 0 }}>
                  Editing that gives
                </span>
              </span>
              <span className="bd-footer-mask">
                <span className="bd-footer-line" style={{ "--i": 1 }}>
                  every story
                </span>
              </span>
              <span className="bd-footer-mask">
                <span className="bd-footer-line" style={{ "--i": 2 }}>
                  <em>a considered cut.</em>
                </span>
              </span>
            </h2>
          </div>

          <div className="bd-footer-hero__actions">
            <Magnetic className="bd-footer-cta-wrap">
              <NavLink to="/contact" className="bd-footer-cta">
                <span className="bd-footer-cta__shine" aria-hidden="true" />
                <span className="bd-footer-cta__label">
                  <RollText text="Start a conversation" />
                </span>
                <span className="bd-footer-cta__icon" aria-hidden="true">
                  <ArrowUpRight
                    size={20}
                    strokeWidth={2}
                    className="bd-footer-cta__arrow"
                  />
                  <ArrowUpRight
                    size={20}
                    strokeWidth={2}
                    className="bd-footer-cta__arrow bd-footer-cta__arrow--next"
                  />
                </span>
              </NavLink>
            </Magnetic>

            <CopyEmail email={email} />
          </div>
        </div>

        {/* ------------------------------------------------ Marquee (decorative: the links are below) */}
        <div className="bd-footer-marquee" aria-hidden="true">
          <div className="bd-footer-marquee__track">
            {[0, 1].map((copy) => (
              <ul className="bd-footer-marquee__group" key={copy}>
                {marqueeItems.map((label) => (
                  <li key={`${copy}-${label}`}>
                    <span>{label}</span>
                    <i className="bd-footer-marquee__star" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        {/* ------------------------------------------------ Columns */}
        <div className="bd-footer-main">
          <div className="bd-footer-column" style={{ "--i": 0 }}>
            <span className="eyebrow">Practice</span>
            <p className="bd-footer-note">
              Independent video editing and post-production for campaign films,
              short-form edits, motion titles, and finishing.
            </p>
            {locationNote && (
              <p className="bd-footer-location">{locationNote}</p>
            )}
          </div>

          <nav
            className="bd-footer-column"
            aria-label="Navigation"
            style={{ "--i": 1 }}
          >
            <h3>Explore</h3>
            <ul>
              {companyLinks.map((item) => (
                <li key={item.label}>
                  <NavLink
                    to={item.path}
                    end={item.path === "/"}
                    className={({ isActive }) =>
                      `bd-footer-link ${isActive ? "is-active" : ""}`
                    }
                  >
                    <span className="bd-footer-link__label">
                      <RollText text={item.label} />
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="bd-footer-link__arrow"
                      aria-hidden="true"
                    />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav
            className="bd-footer-column"
            aria-label="Capabilities"
            style={{ "--i": 2 }}
          >
            <h3>Services</h3>
            <ul>
              {capabilityLinks.map((item) => (
                <li key={item.label}>
                  <NavLink to={item.path} className="bd-footer-link">
                    <span className="bd-footer-link__label">
                      <RollText text={item.label} />
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="bd-footer-link__arrow"
                      aria-hidden="true"
                    />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="bd-footer-column" style={{ "--i": 3 }}>
            <h3>Connect</h3>
            <a href={`mailto:${email}`} className="bd-footer-email">
              <Mail size={15} aria-hidden="true" />
              <span>{email}</span>
            </a>
            <a href={`mailto:${bookingEmail}`} className="bd-footer-email">
              <Mail size={15} aria-hidden="true" />
              <span>{bookingEmail}</span>
            </a>
          </div>
        </div>

        {/* ------------------------------------------------ Giant wordmark (decorative) */}
        <div className="bd-footer-wordmark-wrap">
          <div
            className="bd-footer-wordmark"
            ref={wordmarkRef}
            aria-hidden="true"
          >
            {WORDMARK.map((char, index) =>
              char === " " ? (
                <span
                  className="bd-footer-wordmark__gap"
                  key={`gap-${index}`}
                />
              ) : (
                <span
                  className="bd-footer-wordmark__mask"
                  key={`${char}-${index}`}
                >
                  <span
                    className="bd-footer-wordmark__letter"
                    style={{ "--i": index }}
                    ref={(node) => {
                      letterRefs.current[index] = node;
                    }}
                  >
                    {char}
                  </span>
                </span>
              ),
            )}
          </div>
        </div>

        {/* ------------------------------------------------ Bottom bar */}
        <div className="bd-footer-bottom">
          <div className="bd-footer-legal">
            <span>© {currentYear} Big Day</span>
            <span className="bd-footer-legal-dot" aria-hidden="true">
              ·
            </span>
            <span>Video Editing &amp; Post-Production</span>
          </div>

          <BackToTop onClick={scrollToTop} />
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
