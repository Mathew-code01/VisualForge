import { Fragment, useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Mail } from "lucide-react";
import LogoWordmark from "../../assets/BIG DAY LOGO-02.png";
import LogoMonogram from "../../assets/BIG DAY LOGO-04.png";
import useSiteContent from "../../hooks/useSiteContent.js";

import "../../styles/components/siteFooter.css";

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

const tickerItems = [
  "Commercial Editing",
  "Short-form Content",
  "Motion & Titles",
  "Colour & Finishing",
  "Campaign Films",
  "Post-Production",
];

/* Becomes true once the footer scrolls into view (runs the entrance). */
function useInView(ref, threshold = 0.12) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}

/* Page scroll progress (0 → 1), throttled with requestAnimationFrame. */
function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = null;

    const measure = () => {
      frame = null;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
    };

    const onScroll = () => {
      if (frame === null) frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  return progress;
}

/* Splits text into words that rise out of a mask, one after another. */
function Words({ text, offset = 0 }) {
  const words = text.split(" ");

  return words.map((word, i) => (
    <Fragment key={`${word}-${i}`}>
      <span className="bd-word" style={{ "--i": offset + i }}>
        <span className="bd-word__inner">{word}</span>
      </span>
      {i < words.length - 1 && " "}
    </Fragment>
  ));
}

/* Text that rolls up to a second copy on hover. */
function RollText({ children }) {
  return (
    <span className="bd-roll">
      <span className="bd-roll__track">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </span>
  );
}

function SiteFooter() {
  const content = useSiteContent();
  const currentYear = new Date().getFullYear();
  const footerRef = useRef(null);
  const inView = useInView(footerRef);
  const progress = useScrollProgress();

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || !footerRef.current) return;
    const rect = footerRef.current.getBoundingClientRect();
    footerRef.current.style.setProperty(
      "--bd-spot-x",
      `${event.clientX - rect.left}px`,
    );
    footerRef.current.style.setProperty(
      "--bd-spot-y",
      `${event.clientY - rect.top}px`,
    );
  };

  return (
    <footer
      ref={footerRef}
      className={`bd-footer theme-dark ${inView ? "is-in" : ""}`}
      data-theme="dark"
      onPointerMove={handlePointerMove}
    >
      {/* Ticker band */}
      <div className="bd-footer-ticker" aria-hidden="true">
        <div className="bd-footer-ticker__track">
          {[0, 1].map((set) => (
            <div className="bd-footer-ticker__group" key={set}>
              {[...tickerItems, ...tickerItems].map((item, i) => (
                <span className="bd-footer-ticker__item" key={`${set}-${i}`}>
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="bd-footer-shell">
        <div className="bd-footer-hero">
          <NavLink
            to="/"
            className="bd-footer-brand bd-reveal"
            aria-label="Big Day — Home"
            style={{ "--d": 0 }}
          >
            <img
              src={LogoMonogram}
              alt=""
              aria-hidden="true"
              className="bd-footer-monogram"
            />
            <img src={LogoWordmark} alt="Big Day" className="bd-footer-logo" />
          </NavLink>

          <h2 className="bd-footer-hero__statement">
            <Words text="Editing that gives every story" />{" "}
            <em className="bd-footer-hero__em">
              <Words text="a considered cut." offset={5} />
            </em>
          </h2>
        </div>

        <div className="bd-footer-main">
          <div className="bd-footer-column bd-reveal" style={{ "--d": 1 }}>
            <span className="eyebrow">Practice</span>
            <p className="bd-footer-note">
              Independent video editing and post-production for campaign films,
              short-form edits, motion titles, and finishing.
            </p>
            <NavLink to="/contact" className="bd-footer-cta">
              <RollText>Start a conversation</RollText>
              <ArrowUpRight size={15} aria-hidden="true" />
            </NavLink>
          </div>

          <nav
            className="bd-footer-column bd-reveal"
            style={{ "--d": 2 }}
            aria-label="Navigation"
          >
            <h3>Explore</h3>
            <ul>
              {companyLinks.map((item, i) => (
                <li key={item.label} style={{ "--li": i }}>
                  <NavLink to={item.path} className="bd-footer-link">
                    <span className="bd-footer-index">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <RollText>{item.label}</RollText>
                    <ArrowUpRight
                      className="bd-footer-arrow"
                      size={13}
                      aria-hidden="true"
                    />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav
            className="bd-footer-column bd-reveal"
            style={{ "--d": 3 }}
            aria-label="Capabilities"
          >
            <h3>Services</h3>
            <ul>
              {capabilityLinks.map((item, i) => (
                <li key={item.label} style={{ "--li": i }}>
                  <NavLink to={item.path} className="bd-footer-link">
                    <span className="bd-footer-index">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <RollText>{item.label}</RollText>
                    <ArrowUpRight
                      className="bd-footer-arrow"
                      size={13}
                      aria-hidden="true"
                    />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div
            className="bd-footer-column bd-footer-connect bd-reveal"
            style={{ "--d": 4 }}
          >
            <h3>Connect</h3>
            <a
              href={`mailto:${content.contact.email}`}
              className="bd-footer-email"
            >
              <span className="bd-footer-email__icon">
                <Mail size={15} aria-hidden="true" />
              </span>
              <span>{content.contact.email}</span>
            </a>
            <a
              href={`mailto:${content.contact.bookingEmail}`}
              className="bd-footer-email"
            >
              <span className="bd-footer-email__icon">
                <Mail size={15} aria-hidden="true" />
              </span>
              <span>{content.contact.bookingEmail}</span>
            </a>
          </div>
        </div>

        <div className="bd-footer-bottom bd-reveal" style={{ "--d": 5 }}>
          <div className="bd-footer-legal">
            <span>© {currentYear} Big Day</span>
            <span className="bd-footer-legal-dot" aria-hidden="true">
              ·
            </span>
            <span>Video Editing &amp; Post-Production</span>
          </div>

          <button
            type="button"
            className="bd-footer-top"
            onClick={scrollToTop}
            aria-label="Back to top"
            style={{ "--progress": `${progress * 360}deg` }}
          >
            <RollText>Back to top</RollText>
            <span className="bd-footer-top-icon" aria-hidden="true">
              <ArrowUp size={14} />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
