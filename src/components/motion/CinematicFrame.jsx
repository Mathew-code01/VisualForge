import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import "../../styles/components/motion.css";

/**
 * Scroll-driven expanding/parallax cinematic video frame.
 * Bridges adjacent light/dark sections with GPU-accelerated scale & y motion.
 */
export default function CinematicFrame({ children, className = "" }) {
  const containerRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const scale = useTransform(scrollYProgress, [0, 0.45, 1], [0.94, 1, 0.98]);
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [28, 0, -24]);

  if (prefersReducedMotion) {
    return (
      <div ref={containerRef} className={`vf-cinematic-frame ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`vf-cinematic-frame ${className}`}>
      <motion.div className="vf-cinematic-frame__inner" style={{ scale, y }}>
        {children}
      </motion.div>
    </div>
  );
}
