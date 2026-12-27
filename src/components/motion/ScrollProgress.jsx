import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import "../../styles/components/motion.css";

/**
 * Subtle viewport-top scroll progress rail tied to window scroll position.
 */
export default function ScrollProgress() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      className="vf-scroll-progress"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}
