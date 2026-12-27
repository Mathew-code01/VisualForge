import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutGroup,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Film,
  Layers,
  Sliders,
  Smartphone,
} from "lucide-react";

import useSiteContent from "../../hooks/useSiteContent.js";

import logoWhite from "../../assets/BIG DAY LOGO-02.png";
import logoBlack from "../../assets/BIG DAY LOGO-01.png";
import logoStacked from "../../assets/BIG DAY LOGO-03.png";

import "../../styles/components/siteHeader.css";

/* ==========================================================================
   DATA
========================================================================== */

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

/** One list drives the desktop nav, the full-screen menu and the active-pill logic. */
const NAV_ITEMS = [
  { key: "home", label: "Home", href: "/" },
  { key: "work", label: "Work", href: "/work" },
  { key: "services", label: "Services", href: "/services", mega: true },
  { key: "about", label: "About", href: "/about" },
  { key: "insights", label: "Insights", href: "/insights" },
  { key: "contact", label: "Contact", href: "/contact" },
];

const DESKTOP_BREAKPOINT = 901;
const HOVER_CLOSE_DELAY = 160;
const HEADER_THEME_PROBE_Y = 72;
const HIDE_AFTER_SCROLL = 260;
const SCROLL_DELTA = 6;

const PILL_SPRING = { type: "spring", stiffness: 420, damping: 34, mass: 0.7 };

/* ==========================================================================
   HOOKS
========================================================================== */

function useIsDesktop(breakpoint = DESKTOP_BREAKPOINT) {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= breakpoint,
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

/** Light or dark header, chosen from whichever [data-theme] section sits under it. */
function useHeaderTheme(pathname) {
  const initialTheme = pathname.startsWith("/work/") ? "dark" : "light";
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    let ticking = false;

    const evaluate = () => {
      const sections = Array.from(
        document.querySelectorAll("[data-theme]"),
      ).filter(
        (el) =>
          el !== document.documentElement &&
          !el.classList.contains("bd-header") &&
          !el.classList.contains("bd-mobile"),
      );

      let next = pathname.startsWith("/work/") ? "dark" : "light";

      for (const el of sections) {
        const rect = el.getBoundingClientRect();
        if (
          rect.top <= HEADER_THEME_PROBE_Y &&
          rect.bottom > HEADER_THEME_PROBE_Y
        ) {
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

/**
 * Scroll state: `scrolled` (compact glass bar) and `hidden` (slides away while
 * reading downwards, returns the moment you scroll up). It never hides while a
 * menu is open, and never auto-hides for reduced-motion users.
 */
function useScrollState({ locked, disabled }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;

    const commit = () => {
      const y = window.scrollY;
      const delta = y - last;
      setScrolled(y > 18);

      if (disabled || lockedRef.current || y < 120) {
        setHidden(false);
        last = y;
      } else if (Math.abs(delta) > SCROLL_DELTA) {
        setHidden(y > HIDE_AFTER_SCROLL && delta > 0);
        last = y;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(commit);
        ticking = true;
      }
    };

    commit();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [disabled]);

  useEffect(() => {
    if (locked) setHidden(false);
  }, [locked]);

  const reveal = useCallback(() => setHidden(false), []);
  return { scrolled, hidden, reveal };
}

/* ==========================================================================
   SMALL COMPONENTS
========================================================================== */

/** Each letter rolls up and is replaced by a copy, staggered left to right. */
function RollText({ text }) {
  return (
    <>
      <span className="roll" aria-hidden="true">
        {Array.from(text).map((char, index) => (
          <span
            className="roll__char"
            key={`${char}-${index}`}
            style={{ "--i": index }}
          >
            <span className="roll__face">{char === " " ? "\u00A0" : char}</span>
            <span className="roll__face roll__face--alt">
              {char === " " ? "\u00A0" : char}
            </span>
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/** Pulls its children slightly toward a fine pointer. Off for touch and reduced motion. */
function Magnetic({ children, strength = 0.32, className = "" }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 240, damping: 16, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 240, damping: 16, mass: 0.5 });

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

/** Cursor-following spotlight for cards (writes --mx / --my, no re-render). */
function trackSpotlight(event) {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty(
    "--mx",
    `${event.clientX - box.left}px`,
  );
  event.currentTarget.style.setProperty("--my", `${event.clientY - box.top}px`);
}

/* ==========================================================================
   HEADER
========================================================================== */

export default function SiteHeader() {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();
  const pageTheme = useHeaderTheme(location.pathname);
  const content = useSiteContent();
  const contactEmail = content?.contact?.email || "hello@bigday.com";

  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoverKey, setHoverKey] = useState(null);

  const { scrolled, hidden, reveal } = useScrollState({
    locked: mobileOpen || servicesOpen,
    disabled: Boolean(reduceMotion),
  });

  // The full-screen menu is always dark, so the bar above it must be too.
  const theme = mobileOpen ? "dark" : pageTheme;
  const isLight = theme === "light";

  const servicesRef = useRef(null);
  const hoverCloseTimer = useRef(null);
  const menuButtonRef = useRef(null);
  const firstMobileLinkRef = useRef(null);

  /* ---- route changes close everything ---- */
  useEffect(() => {
    setServicesOpen(false);
    setMobileOpen(false);
    setHoverKey(null);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (isDesktop) setMobileOpen(false);
    else setServicesOpen(false);
  }, [isDesktop]);

  /* ---- scroll lock while the full-screen menu is open ---- */
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  /* ---- move focus into the menu once it has opened ---- */
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const timer = setTimeout(
      () => firstMobileLinkRef.current?.focus({ preventScroll: true }),
      420,
    );
    return () => clearTimeout(timer);
  }, [mobileOpen]);

  /* ---- outside click closes the services menu ---- */
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (servicesRef.current && !servicesRef.current.contains(event.target)) {
        setServicesOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  /* ---- keyboard: Escape closes; Tab stays inside the open full-screen menu ---- */
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (mobileOpen) menuButtonRef.current?.focus();
        setServicesOpen(false);
        setMobileOpen(false);
        return;
      }

      if (event.key === "Tab" && mobileOpen) {
        const nodes = Array.from(
          document.querySelectorAll(
            ".bd-header__logo, .bd-header__menu-button, .bd-mobile a[href]",
          ),
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  /* ---- services hover intent ---- */
  const openServicesOnHover = useCallback(() => {
    clearTimeout(hoverCloseTimer.current);
    setServicesOpen(true);
  }, []);

  const closeServicesOnHover = useCallback(() => {
    hoverCloseTimer.current = setTimeout(
      () => setServicesOpen(false),
      HOVER_CLOSE_DELAY,
    );
  }, []);

  useEffect(() => () => clearTimeout(hoverCloseTimer.current), []);

  const toggleMobile = useCallback(
    () => setMobileOpen((current) => !current),
    [],
  );
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  /* ---- active state ---- */
  const isActive = (href) => {
    if (href === "/") return location.pathname === "/";
    return (
      location.pathname === href || location.pathname.startsWith(`${href}/`)
    );
  };

  const activeKey = NAV_ITEMS.find((item) => isActive(item.href))?.key ?? null;
  const highlightKey = hoverKey ?? activeKey;
  const pillTransition = reduceMotion ? { duration: 0 } : PILL_SPRING;

  const renderPill = (key) =>
    highlightKey === key ? (
      <motion.span
        layoutId="bd-nav-pill"
        className="bd-header__pill"
        transition={pillTransition}
        aria-hidden="true"
      />
    ) : null;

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
        data-hidden={hidden ? "true" : "false"}
        data-theme={theme}
        onFocus={reveal}
        className={[
          "bd-header",
          scrolled ? "bd-header--scrolled" : "",
          mobileOpen ? "bd-header--menu-open" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="bd-header__inner">
          {/* ---------------- Logo ---------------- */}
          <Link
            to="/"
            className="bd-header__logo"
            aria-label="Big Day — Home"
            onClick={closeMobile}
          >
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

          {/* ---------------- Desktop nav ---------------- */}
          {isDesktop && (
            <nav
              className="bd-header__nav"
              aria-label="Primary navigation"
              onMouseLeave={() => setHoverKey(null)}
            >
              <LayoutGroup id="bd-nav">
                {NAV_ITEMS.map((item, index) => {
                  if (item.mega) {
                    const servicesActive =
                      location.pathname.startsWith("/services");
                    return (
                      <div
                        key={item.key}
                        className="bd-header__services"
                        ref={servicesRef}
                        style={{ "--i": index }}
                        onMouseEnter={() => {
                          openServicesOnHover();
                          setHoverKey(item.key);
                        }}
                        onMouseLeave={closeServicesOnHover}
                      >
                        <div
                          className={[
                            "bd-header__nav-link",
                            "bd-header__nav-link--services",
                            servicesOpen ? "is-open" : "",
                            servicesActive ? "is-active" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          {renderPill(item.key)}
                          <Link
                            to={item.href}
                            className="bd-header__services-label"
                            aria-current={servicesActive ? "page" : undefined}
                            onFocus={() => setHoverKey(item.key)}
                            onBlur={() => setHoverKey(null)}
                          >
                            <RollText text={item.label} />
                          </Link>

                          <button
                            type="button"
                            className="bd-header__services-toggle"
                            onClick={() =>
                              setServicesOpen((current) => !current)
                            }
                            aria-expanded={servicesOpen}
                            aria-haspopup="true"
                            aria-controls="bd-services-menu"
                            aria-label={
                              servicesOpen
                                ? "Close services menu"
                                : "Open services menu"
                            }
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
                            <span className="bd-header__mega-label">
                              Post-production disciplines
                            </span>
                            <span className="bd-header__mega-count mono">
                              01 — 04
                            </span>
                          </div>

                          <div className="bd-header__mega-grid">
                            {SERVICES.map((service, serviceIndex) => {
                              const Icon = service.icon;
                              return (
                                <Link
                                  key={service.number}
                                  to={service.href}
                                  role="menuitem"
                                  className="bd-header__service-card"
                                  style={{ "--i": serviceIndex }}
                                  tabIndex={servicesOpen ? 0 : -1}
                                  onMouseMove={trackSpotlight}
                                  onClick={() => setServicesOpen(false)}
                                >
                                  <div className="bd-header__service-head">
                                    <span className="bd-header__service-number mono">
                                      {service.number}
                                    </span>
                                    <span className="bd-header__service-icon">
                                      <Icon
                                        size={17}
                                        strokeWidth={1.6}
                                        aria-hidden="true"
                                      />
                                    </span>
                                  </div>
                                  <h3 className="bd-header__service-title">
                                    {service.title}
                                  </h3>
                                  <p className="bd-header__service-text">
                                    {service.description}
                                  </p>
                                  <ArrowUpRight
                                    className="bd-header__service-arrow"
                                    size={16}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                  />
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
                            <ArrowRight
                              size={15}
                              strokeWidth={1.7}
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.key}
                      to={item.href}
                      style={{ "--i": index }}
                      className={`bd-header__nav-link ${isActive(item.href) ? "is-active" : ""}`}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      onMouseEnter={() => setHoverKey(item.key)}
                      onFocus={() => setHoverKey(item.key)}
                      onBlur={() => setHoverKey(null)}
                    >
                      {renderPill(item.key)}
                      <RollText text={item.label} />
                    </Link>
                  );
                })}
              </LayoutGroup>
            </nav>
          )}

          {/* ---------------- Actions ---------------- */}
          <div className="bd-header__actions">
            <Magnetic className="bd-header__cta-wrap">
              <Link to="/contact" className="bd-header__cta">
                <span className="bd-header__cta-shine" aria-hidden="true" />
                <span className="bd-header__cta-label">
                  <RollText text="Start a Project" />
                </span>
                <span className="bd-header__cta-icon" aria-hidden="true">
                  <ArrowUpRight
                    size={15}
                    strokeWidth={2}
                    className="bd-header__cta-arrow"
                  />
                  <ArrowUpRight
                    size={15}
                    strokeWidth={2}
                    className="bd-header__cta-arrow bd-header__cta-arrow--next"
                  />
                </span>
              </Link>
            </Magnetic>

            <button
              type="button"
              ref={menuButtonRef}
              className={`bd-header__menu-button ${mobileOpen ? "bd-header__menu-button--open" : ""}`}
              onClick={toggleMobile}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="bd-mobile-navigation"
            >
              <span className="bd-burger" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ---------------- Full-screen menu (tablet + phone) ---------------- */}
      <aside
        id="bd-mobile-navigation"
        data-theme="dark"
        className={`bd-mobile ${mobileOpen ? "bd-mobile--open" : ""}`}
        aria-hidden={!mobileOpen}
        aria-label="Site menu"
        inert={mobileOpen ? undefined : ""}
      >
        <span className="bd-mobile__orb bd-mobile__orb--a" aria-hidden="true" />
        <span className="bd-mobile__orb bd-mobile__orb--b" aria-hidden="true" />
        <span className="bd-mobile__ghost" aria-hidden="true">
          BD
        </span>

        <div className="bd-mobile__inner">
          <p className="bd-mobile__intro">
            <span className="eyebrow">Big Day</span>
            <span className="bd-mobile__intro-text">
              Commercial editing, short-form content, and considered
              post-production.
            </span>
          </p>

          <nav className="bd-mobile__nav" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item, index) => (
              <div
                className="bd-mobile__row"
                key={item.key}
                style={{ "--i": index }}
              >
                <Link
                  to={item.href}
                  ref={index === 0 ? firstMobileLinkRef : undefined}
                  className={`bd-mobile__nav-link ${isActive(item.href) ? "is-active" : ""}`}
                  tabIndex={mobileOpen ? 0 : -1}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  onClick={closeMobile}
                >
                  <span className="bd-mobile__nav-index mono">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="bd-mobile__nav-label">{item.label}</span>
                  <ArrowUpRight
                    className="bd-mobile__nav-arrow"
                    size={22}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ))}
          </nav>

          <div
            className="bd-mobile__services"
            style={{ "--i": NAV_ITEMS.length }}
          >
            <span className="bd-mobile__services-label">Services</span>
            <ul>
              {SERVICES.map((service) => (
                <li key={service.number}>
                  <Link
                    to={service.href}
                    className="bd-mobile__chip"
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={closeMobile}
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="bd-mobile__footer"
            style={{ "--i": NAV_ITEMS.length + 1 }}
          >
            <Link
              to="/contact"
              className="bd-mobile__cta"
              tabIndex={mobileOpen ? 0 : -1}
              onClick={closeMobile}
            >
              <span>Start a Project</span>
              <span className="bd-mobile__cta-icon" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={2} />
              </span>
            </Link>
            <a
              className="bd-mobile__email"
              href={`mailto:${contactEmail}`}
              tabIndex={mobileOpen ? 0 : -1}
            >
              {contactEmail}
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
