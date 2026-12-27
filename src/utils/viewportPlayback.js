let observerId = 0;

function defaultMaxConcurrent() {
  if (typeof window === "undefined") return 2;
  const isSmallScreen = window.matchMedia?.("(max-width: 768px)")?.matches;
  const isSaveData = Boolean(window.navigator?.connection?.saveData);
  if (isSaveData) return 1;
  return isSmallScreen ? 2 : 4;
}

/**
 * Coordinates automatic muted playback across all visible videos on a page.
 * Unlike a single-winner lock, every eligible video in the viewport can play
 * simultaneously up to `maxConcurrent`, ordered by priority then visibility ratio.
 */
export function createViewportPlaybackCoordinator({
  threshold = [0, 0.25, 0.5],
  rootMargin = "180px 0px",
  settleMs = 140,
  maxConcurrent,
} = {}) {
  const registrations = new Map();
  let timer = null;

  function choose() {
    timer = null;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      registrations.forEach((item) => item.onActive?.(false));
      return;
    }

    const limit = Math.max(1, maxConcurrent ?? defaultMaxConcurrent());
    const visible = [...registrations.values()].filter(
      (item) => item.visible && item.eligible
    );

    if (!visible.length) {
      registrations.forEach((item) => item.onActive?.(false));
      return;
    }

    const sorted = visible.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (b.intersectionRatio !== a.intersectionRatio) {
        return b.intersectionRatio - a.intersectionRatio;
      }
      return a.order - b.order;
    });

    const activeIds = new Set(sorted.slice(0, limit).map((item) => item.id));
    registrations.forEach((item) => item.onActive?.(activeIds.has(item.id)));
  }

  function schedule() {
    if (typeof window === "undefined") return;
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(choose, settleMs);
  }

  const handleVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      if (timer) window.clearTimeout(timer);
      timer = null;
      registrations.forEach((item) => item.onActive?.(false));
      return;
    }
    schedule();
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  const observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const id = entry.target.dataset.viewportPlaybackId;
              const item = registrations.get(id);
              if (!item) continue;

              const isNear = entry.isIntersecting;
              const isMeaningfullyVisible =
                isNear && entry.intersectionRatio >= item.minRatio;

              if (isNear) {
                item.onVisibility?.(true);
              }
              item.visible = isMeaningfullyVisible;
              item.intersectionRatio = entry.intersectionRatio;
            }
            schedule();
          },
          { threshold, rootMargin }
        )
      : null;

  return {
    register(
      element,
      { priority = 0, eligible = true, minRatio = 0.2, onActive, onVisibility } = {}
    ) {
      const id = `viewport-video-${++observerId}`;
      const order = observerId;
      element.dataset.viewportPlaybackId = id;
      registrations.set(id, {
        id,
        order,
        element,
        priority,
        eligible,
        minRatio,
        visible: false,
        intersectionRatio: 0,
        onActive,
        onVisibility,
      });
      observer?.observe(element);
      return () => {
        observer?.unobserve(element);
        registrations.delete(id);
        schedule();
      };
    },
    refresh() {
      schedule();
    },
    dispose() {
      if (timer) window.clearTimeout(timer);
      timer = null;
      observer?.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      registrations.clear();
    },
  };
}
