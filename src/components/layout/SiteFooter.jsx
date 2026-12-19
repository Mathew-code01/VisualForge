

// src/components/layout/SiteFooter.jsx
// src/components/layout/SiteFooter.jsx

// src/components/layout/SiteFooter.jsx

import { NavLink } from "react-router-dom";
import {
  FiArrowUpRight,
  FiMail,
  FiArrowUp,

} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import Logo from "../../assets/BIG DAY LOGO-04.png";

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
  { label: "Motion & Graphics", path: "/services#motion-graphics" },
  { label: "Colour & Finishing", path: "/services#colour-finishing" },
];

function SiteFooter() {
  const currentYear = new Date().getFullYear();

  const developerWhatsapp =
    "https://wa.me/2349065692168?text=Hello%20Mathew,%20I%20saw%20your%20work%20on%20BigDay%20and%20would%20like%20to%20discuss%20a%20project.";

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="bd-footer theme-dark noise" data-theme="dark">
      <div className="bd-footer-shell">
        {/* ================================================
            SECTION 1 — LARGE BRAND STATEMENT
        ================================================ */}

        <div className="bd-footer-hero">
  <NavLink to="/" className="bd-footer-brand">
    <img src={Logo} alt="Big Day" className="bd-footer-logo" />
  </NavLink>

  <h2 className="bd-footer-hero__statement">
    Editing that gives every story
    <span className="gradient-text"> a considered cut.</span>
  </h2>
</div>
        

        {/* ================================================
            SECTION 2 — FOUR COLUMNS
        ================================================ */}

        <div className="bd-footer-main">
          <div className="bd-footer-column bd-footer-status-column">
            <span className="eyebrow">Video Editing &amp; Post-production</span>
            <div className="bd-footer-status">
              <span className="bd-footer-status-dot" />
              <span>Commercial, short-form and finishing</span>
            </div>
          </div>

          <nav className="bd-footer-column" aria-label="Company">
            <h3>Company</h3>
            <ul>
              {companyLinks.map((item) => (
                <li key={item.label}>
                  <NavLink to={item.path}>
                    <span>{item.label}</span>
                    <FiArrowUpRight />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="bd-footer-column" aria-label="Capabilities">
            <h3>Capabilities</h3>
            <ul>
              {capabilityLinks.map((item) => (
                <li key={item.label}>
                  <NavLink to={item.path}>
                    <span>{item.label}</span>
                    <FiArrowUpRight />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="bd-footer-column bd-footer-connect">
            <h3>Connect</h3>

            <a href="mailto:hello@bigday.com" className="bd-footer-email">
              <FiMail />
              <span>hello@bigday.com</span>
            </a>

            <a
              href={developerWhatsapp}
              target="_blank"
              rel="noreferrer"
              className="bd-footer-whatsapp"
            >
              <FaWhatsapp />
              <span>Talk on WhatsApp</span>
              <FiArrowUpRight />
            </a>

          </div>
        </div>

        {/* ================================================
            SECTION 3 — LARGE CREATIVE STATEMENT
        ================================================ */}

        <section className="bd-footer-statement">
          <span className="gradient-line" />
          <p>
            A considered edit brings
            <br />
            a story into focus.
          </p>
        </section>

        {/* ================================================
            SECTION 4 — BOTTOM BAR
        ================================================ */}

        <div className="bd-footer-bottom">
          <div className="bd-footer-legal">
            <span>© {currentYear} Big Day.</span>
            <span className="bd-footer-legal-dot">•</span>
            <span>All rights reserved.</span>
          </div>

          <div className="bd-footer-credit">
            <span>Built by</span>
            <a href={developerWhatsapp} target="_blank" rel="noreferrer">
              Mathew Oloyede
              <FiArrowUpRight />
            </a>
          </div>

          <button type="button" className="bd-footer-top" onClick={scrollToTop} aria-label="Back to top">
            <span>Back to top</span>
            <span className="bd-footer-top-icon">
              <FiArrowUp />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
