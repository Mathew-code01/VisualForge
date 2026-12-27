import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Lightweight 3D-projected luminous depth field rendered on Canvas2D.
 * Gives obsidian dark sections atmospheric motion without heavy WebGL bundle overhead.
 */
export default function AmbientDepthCanvas({ className = "" }) {
  const canvasRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let pointerX = 0;
    let pointerY = 0;

    const points = Array.from({ length: 42 }, (_, i) => ({
      x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
      y: (Math.sin(i * 78.233) * 43758.5453) % 1,
      z: (i % 10) / 10 + 0.15,
      size: 1.2 + (i % 3) * 0.7,
    })).map((p) => ({
      x: (Math.abs(p.x) - 0.5) * 2,
      y: (Math.abs(p.y) - 0.5) * 2,
      z: p.z,
      size: p.size,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e) => {
      pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;
    let running = false;

    const render = () => {
      if (!running) return;
      t += 0.004;
      ctx.clearRect(0, 0, width, height);

      for (const p of points) {
        p.z -= 0.0009;
        if (p.z <= 0.1) p.z = 1.1;

        const scale = 0.65 / p.z;
        const sx = width * 0.5 + (p.x * width * 0.42 + pointerX * 36 + Math.sin(t + p.y * 2) * 14) * scale;
        const sy = height * 0.5 + (p.y * height * 0.42 + pointerY * 24 + Math.cos(t + p.x * 2) * 10) * scale;
        const alpha = Math.max(0, Math.min(0.42, (1.15 - p.z) * 0.42));

        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.8, p.size * scale * 0.9), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    // Only animate while the canvas is actually on screen and the tab is
    // visible. Otherwise the loop burns battery for nothing.
    let onScreen = true;
    const sync = () => {
      const shouldRun = onScreen && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        rafId = window.requestAnimationFrame(render);
      } else if (!shouldRun && running) {
        running = false;
        window.cancelAnimationFrame(rafId);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className={`vf-depth-canvas ${className}`}
      aria-hidden="true"
    />
  );
}
