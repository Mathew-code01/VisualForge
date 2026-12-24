import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Film,
  Layers,
  Menu,
  Sliders,
  Smartphone,
  X,
} from "lucide-react";

import logoWhite from "../../assets/BIG DAY LOGO-02.png";
import logoBlack from "../../assets/BIG DAY LOGO-01.png";
import logoStacked from "../../assets/BIG DAY LOGO-03.png";

import "../../styles/components/siteHeader.css";

const SERVICES = [
  {
    number: "01",
    title: "Commercial editing",
    description: "Campaign films shaped around a clear idea.",
    href: "/services#commercial-editing",
    icon: Film,
  },
  {
    number: "02",
    title: "Short-form content",
    description: "Focused cut-downs made for each placement.",
    href: "/services#social-content",
    icon: Smartphone,
  },
  {
    number: "03",
    title: "Motion & titles",
    description: "Graphic movement that clarifies the story.",
    href: "/services#motion-graphics",
    icon: Layers,
  },
  {
    number: "04",
    title: "Colour & finishing",
    description: "Picture, sound, and agreed master delivery.",
    href: "/services#colour-finishing",
    icon: Sliders,
  },
];

const DESKTOP_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
];

const MOBILE_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "Services", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
];

const DESKTOP_BREAKPOINT = 901;
const HOVER_CLOSE_DELAY = 160;
const HEADER_THEME_PROBE_Y = 72;

function useIsDesktop(breakpoint = DESKTOP_BREAKPOINT) {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= breakpoint
  );

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const handle = (event) => setIsDesktop(event.matches);

    handle(mql);
    mql.addEventListener("change", handle);
    return () => mql.removeEventListener("change", handle);
  }, [breakpoint]);

  return isDesktop;
}

function useHeaderTheme(pathname) {
  const initialTheme = pathname.startsWith("/work/") ? "dark" : "light";
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    let ticking = false;

    const evaluate = () => {
      const sections = Array.from(document.querySelectorAll("[data-theme]")).filter(
        (el) =>
          el !== document.documentElement &&
          !el.classList.contains("bd-header") &&
          !el.classList.contains("bd-mobile")
      );

      let next = pathname.startsWith("/work/") ? "dark" : "light";

      for (const el of sections) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= HEADER_THEME_PROBE_Y && rect.bottom > HEADER_THEME_PROBE_Y) {
          next = el.dataset.theme || next;
        }
      }

      setTheme(next);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(evaluate);
        ticking = true;
      }
    };

    evaluate();
    const rafId = window.requestAnimationFrame(evaluate);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const observer = new MutationObserver(onScroll);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
    };
  }, [pathname]);

  return theme;
}

export default function SiteHeader() {
  const location = useLocation();
  const isDesktop = useIsDesktop();
  const theme = useHeaderTheme(location.pathname);
  const isLight = theme === "light";

  const [scrolled, setScrolled] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const servicesRef = useRef(null);
  const hoverCloseTimer = useRef(null);

  useEffect(() => {
    let ticking = false;
    const commit = () => {
      setScrolled(window.scrollY > 18);
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(commit);
        ticking = true;
      }
    };

    commit();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setServicesOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (isDesktop) {
      setMobileOpen(false);
    } else {
      setServicesOpen(false);
    }
  }, [isDesktop]);

  useEffect(() => {
    if (!mobileOpen) {
      document.body.style.overflow = "";
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (servicesRef.current && !servicesRef.current.contains(event.target)) {
        setServicesOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setServicesOpen(false);
      setMobileOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const openServicesOnHover = useCallback(() => {
    clearTimeout(hoverCloseTimer.current);
    setServicesOpen(true);
  }, []);

  const closeServicesOnHover = useCallback(() => {
    hoverCloseTimer.current = setTimeout(() => setServicesOpen(false), HOVER_CLOSE_DELAY);
  }, []);

  useEffect(() => () => clearTimeout(hoverCloseTimer.current), []);

  const toggleMobile = useCallback(() => setMobileOpen((current) => !current), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const isActive = (href) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname === href || location.pathname.startsWith(`${href}/`);
  };

  const isServicesActive = location.pathname.startsWith("/services");

  return (
    <>
      {isDesktop && (
        <div
          className={`bd-header__scrim ${servicesOpen ? "bd-header__scrim--visible" : ""}`}
          aria-hidden="true"
          onClick={() => setServicesOpen(false)}
        />
      )}

      <header
        data-header-state={scrolled ? "scrolled" : "top"}
        data-theme={theme}
        className={[
          "bd-header",
          scrolled ? "bd-header--scrolled" : "",
          mobileOpen ? "bd-header--menu-open" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="bd-header__inner">
          <Link to="/" className="bd-header__logo" aria-label="Big Day — Home" onClick={closeMobile}>
            <img
              src={isLight ? logoBlack : logoWhite}
              alt="Big Day"
              className="bd-header__logo-image bd-header__logo-image--wide"
            />
            <img
              src={logoStacked}
              alt=""
              aria-hidden="true"
              className={[
                "bd-header__logo-image",
                "bd-header__logo-image--stacked",
                isLight ? "bd-header__logo-image--light-badge" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          </Link>

          {isDesktop && (
            <nav className="bd-header__nav" aria-label="Primary navigation">
              <div
                className="bd-header__services"
                ref={servicesRef}
                onMouseEnter={openServicesOnHover}
                onMouseLeave={closeServicesOnHover}
              >
                <div
                  className={[
                    "bd-header__nav-link",
                    "bd-header__nav-link--services",
                    servicesOpen ? "is-open" : "",
                    isServicesActive ? "is-active" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <Link
                    to="/services"
                    className="bd-header__services-label"
                    aria-current={isServicesActive ? "page" : undefined}
                  >
                    Services
                  </Link>

                  <button
                    type="button"
                    className="bd-header__services-toggle"
                    onClick={() => setServicesOpen((c) => !c)}
                    aria-expanded={servicesOpen}
                    aria-haspopup="true"
                    aria-controls="bd-services-menu"
                    aria-label={servicesOpen ? "Close services menu" : "Open services menu"}
                  >
                    <ChevronDown
                      size={14}
                      strokeWidth={1.8}
                      className={`bd-header__chevron ${servicesOpen ? "is-open" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div
                  id="bd-services-menu"
                  role="menu"
                  aria-hidden={!servicesOpen}
                  className={`bd-header__mega ${servicesOpen ? "bd-header__mega--open" : ""}`}
                >
                  <div className="bd-header__mega-top">
                    <span className="bd-header__mega-label">Post-production disciplines</span>
                    <span className="bd-header__mega-count mono">01 — 04</span>
                  </div>

                  <div className="bd-header__mega-grid">
                    {SERVICES.map((service) => {
                      const Icon = service.icon;
                      return (
                        <Link
                          key={service.number}
                          to={service.href}
                          role="menuitem"
                          className="bd-header__service-card"
                          tabIndex={servicesOpen ? 0 : -1}
                          onClick={() => setServicesOpen(false)}
                        >
                          <div className="bd-header__service-head">
                            <span className="bd-header__service-number mono">{service.number}</span>
                            <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                          </div>
                          <h3 className="bd-header__service-title">{service.title}</h3>
                          <p className="bd-header__service-text">{service.description}</p>
                        </Link>
                      );
                    })}
                  </div>

                  <Link
                    to="/services"
                    className="bd-header__mega-link"
                    tabIndex={servicesOpen ? 0 : -1}
                    onClick={() => setServicesOpen(false)}
                  >
                    <span>Explore all services</span>
                    <ArrowRight size={15} strokeWidth={1.7} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {DESKTOP_NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`bd-header__nav-link ${isActive(item.href) ? "is-active" : ""}`}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          <div className="bd-header__actions">
            <Link to="/contact" className="bd-header__cta">
              <span>Start a Project</span>
              <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </Link>

            <button
              type="button"
              className={`bd-header__menu-button ${mobileOpen ? "bd-header__menu-button--open" : ""}`}
              onClick={toggleMobile}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="bd-mobile-navigation"
            >
              {mobileOpen ? (
                <X size={20} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Menu size={20} strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <aside
        id="bd-mobile-navigation"
        data-theme={theme}
        className={`bd-mobile ${mobileOpen ? "bd-mobile--open" : ""}`}
        aria-hidden={!mobileOpen}
      >
        <div className="bd-mobile__inner">
          <div className="bd-mobile__intro">
            <span className="eyebrow">Big Day</span>
            <p>Commercial editing, short-form content, and considered post-production.</p>
          </div>

          <nav className="bd-mobile__nav" aria-label="Mobile navigation">
            {MOBILE_NAV_LINKS.map((item, index) => (
              <Link
                key={item.label}
                to={item.href}
                className={`bd-mobile__nav-link ${isActive(item.href) ? "is-active" : ""}`}
                tabIndex={mobileOpen ? 0 : -1}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={closeMobile}
              >
                <span className="bd-mobile__nav-index mono">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{item.label}</span>
                <ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            ))}
          </nav>

          <div className="bd-mobile__footer">
            <Link
              to="/contact"
              className="bd-mobile__cta"
              tabIndex={mobileOpen ? 0 : -1}
              onClick={closeMobile}
            >
              <span>Start a Project</span>
              <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
            </Link>
            <p className="bd-mobile__footer-note">hello@bigday.com</p>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="bd-backdrop"
          aria-label="Close navigation"
          onClick={closeMobile}
        />
      )}
    </>
  );
}
