import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

const pad = (n) => String(n).padStart(2, "0");

function Step({ index, total, label, progress, reduce }) {
  const at = total > 1 ? index / (total - 1) : 0;
  const lit = useTransform(progress, [Math.max(0, at - 0.08), at], [0, 1]);
  return (
    <li className="proc__step">
      <motion.span className="proc__dot" style={reduce ? { opacity: 1, scale: 1 } : { opacity: lit, scale: lit }} aria-hidden="true" />
      <span className="proc__no mono">{pad(index + 1)}</span>
      <strong>{label}</strong>
    </li>
  );
}

/** A rail that draws itself as the steps enter view, lighting each stage in turn. */
export default function ProcessTimeline({ steps }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 88%", "end 62%"] });
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div className="proc" ref={ref}>
      <div className="proc__rail" aria-hidden="true">
        <motion.span className="proc__fill" style={{ scaleX: reduce ? 1 : scaleX }} />
      </div>
      <ol className="proc__steps">
        {steps.map((label, i) => (
          <Step key={label} index={i} total={steps.length} label={label} progress={scrollYProgress} reduce={reduce} />
        ))}
      </ol>
    </div>
  );
}
