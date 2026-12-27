import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import logoWhite from "../../assets/BIG DAY LOGO-02.png";
import "../../styles/components/motion.css";

const SESSION_KEY = "vf_intro_seen";

/**
 * Brief, non-blocking branded entrance reveal.
 * Runs at most once per browser session using pure CSS keyframes so first paint
 * is never blocked on JS animation frames, and skips under reduced motion.
 */
export default function SitePreloader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return !window.sessionStorage.getItem(SESSION_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible || prefersReducedMotion) {
      setVisible(false);
      return;
    }

    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing.
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 700);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion]);

  if (!visible || prefersReducedMotion) return null;

  return (
    <div className="vf-preloader vf-preloader--animate" aria-hidden="true">
      <img src={logoWhite} alt="" className="vf-preloader__logo" />
      <span className="vf-preloader__bar" />
    </div>
  );
}
