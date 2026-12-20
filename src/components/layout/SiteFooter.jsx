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

function SiteFooter() {
  const content = useSiteContent();
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="bd-footer theme-dark" data-theme="dark">
      <div className="bd-footer-shell">
        <div className="bd-footer-hero">
          <NavLink to="/" className="bd-footer-brand" aria-label="Big Day — Home">
            <img src={LogoMonogram} alt="" aria-hidden="true" className="bd-footer-monogram" />
            <img src={LogoWordmark} alt="Big Day" className="bd-footer-logo" />
          </NavLink>

          <h2 className="bd-footer-hero__statement">
            Editing that gives every story <em>a considered cut.</em>
          </h2>
        </div>

        <div className="bd-footer-main">
          <div className="bd-footer-column">
            <span className="eyebrow">Practice</span>
            <p className="bd-footer-note">
              Independent video editing and post-production for campaign films, short-form edits,
              motion titles, and finishing.
            </p>
            <NavLink to="/contact" className="vf-link bd-footer-cta">
              Start a conversation <ArrowUpRight size={15} aria-hidden="true" />
            </NavLink>
          </div>

          <nav className="bd-footer-column" aria-label="Navigation">
            <h3>Explore</h3>
            <ul>
              {companyLinks.map((item) => (
                <li key={item.label}>
                  <NavLink to={item.path}>
                    <span>{item.label}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="bd-footer-column" aria-label="Capabilities">
            <h3>Services</h3>
            <ul>
              {capabilityLinks.map((item) => (
                <li key={item.label}>
                  <NavLink to={item.path}>
                    <span>{item.label}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="bd-footer-column">
            <h3>Connect</h3>
            <a href={`mailto:${content.contact.email}`} className="bd-footer-email">
              <Mail size={15} aria-hidden="true" />
              <span>{content.contact.email}</span>
            </a>
            <a href={`mailto:${content.contact.bookingEmail}`} className="bd-footer-email">
              <Mail size={15} aria-hidden="true" />
              <span>{content.contact.bookingEmail}</span>
            </a>
          </div>
        </div>

        <div className="bd-footer-bottom">
          <div className="bd-footer-legal">
            <span>© {currentYear} Big Day</span>
            <span className="bd-footer-legal-dot" aria-hidden="true">·</span>
            <span>Video Editing &amp; Post-Production</span>
          </div>

          <button
            type="button"
            className="bd-footer-top"
            onClick={scrollToTop}
            aria-label="Back to top"
          >
            <span>Back to top</span>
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
