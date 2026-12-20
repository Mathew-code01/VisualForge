import { Suspense } from "react";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Outlet, useLocation } from "react-router-dom";
import SiteHeader from "../components/layout/SiteHeader";
import SiteFooter from "../components/layout/SiteFooter";
import ScrollToTop from "../components/ScrollToTop";
import ScrollProgress from "../components/motion/ScrollProgress";
import SitePreloader from "../components/motion/SitePreloader";
import ErrorBoundary from "../components/ErrorBoundary";
import Seo from "../components/Seo";
import { EDITORIAL_EASE } from "../utils/motion";

const ROUTE_META = {
  "/": {
    title: "Big Day — Video Editing & Post-Production",
    description:
      "Explore published films, campaign edits, and short-form work shaped by Big Day.",
  },
  "/work": {
    title: "Work — Big Day",
    description:
      "Browse published video projects, campaign films, and editorial post-production by Big Day.",
  },
  "/services": {
    title: "Services — Big Day",
    description:
      "Commercial editing, short-form content, motion titles, and colour finishing shaped around the brief.",
  },
  "/about": {
    title: "About — Big Day",
    description:
      "A design-led approach to video editing, visual storytelling, and post-production.",
  },
  "/contact": {
    title: "Contact — Big Day",
    description: "Share a video project brief or editing enquiry with Big Day.",
  },
  "/insights": {
    title: "Insights — Big Day",
    description:
      "Explore published films and studio notes on the moving image from Big Day.",
  },
};

function RouteFallback() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      Loading page…
    </div>
  );
}

export default function MainLayout() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const metadata = ROUTE_META[pathname] || {
    title: "Big Day — Video Editing & Post-Production",
    description: "Video work and post-production by Big Day.",
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="page-wrapper">
        <Seo {...metadata} />
        <ScrollToTop />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <ScrollProgress />
        <SitePreloader />
        <SiteHeader />
        <motion.main
          id="main-content"
          key={pathname}
          initial={reduceMotion ? false : { opacity: 1, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: EDITORIAL_EASE }}
        >
          <ErrorBoundary>
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </motion.main>
        <SiteFooter />
      </div>
    </MotionConfig>
  );
}
