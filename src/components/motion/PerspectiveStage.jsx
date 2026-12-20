import { useCallback, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import "../../styles/components/motion.css";

/**
 * Pointer-reactive 3D perspective stage for featured video frames.
 * Automatically flattens on touch devices and when reduced motion is enabled.
 */
export default function PerspectiveStage({ children, className = "", maxTilt = 4.5 }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 180, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 180, damping: 24 });

  const handlePointerMove = useCallback(
    (event) => {
      if (prefersReducedMotion || event.pointerType !== "mouse" || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      rotateXRaw.set(-py * maxTilt * 2);
      rotateYRaw.set(px * maxTilt * 2);
    },
    [maxTilt, prefersReducedMotion, rotateXRaw, rotateYRaw]
  );

  const handlePointerLeave = useCallback(() => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  }, [rotateXRaw, rotateYRaw]);

  if (prefersReducedMotion) {
    return <div className={`vf-perspective ${className}`}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={`vf-perspective ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div
        className="vf-perspective__plane"
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
