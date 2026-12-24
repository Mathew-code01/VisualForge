import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation } from "react-router-dom";

export default function PageTransition({ children }) {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const transition = {
    duration: reduceMotion ? 0 : 0.22,
    ease: [0.22, 0.72, 0.26, 1],
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        id="main-content"
        key={pathname}
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 8, clipPath: "inset(0 0 2% 0)" }
        }
        animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0 0)" }}
        exit={
          reduceMotion
            ? { opacity: 1 }
            : { opacity: 0, y: -4, clipPath: "inset(0 0 2% 0)" }
        }
        transition={transition}
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}