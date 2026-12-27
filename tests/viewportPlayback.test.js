import test from "node:test";
import assert from "node:assert/strict";
import { createViewportPlaybackCoordinator } from "../src/utils/viewportPlayback.js";

function withMockDom(run) {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevIO = globalThis.IntersectionObserver;

  let observerCb = null;
  const listeners = new Map();

  globalThis.document = {
    visibilityState: "visible",
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
  };
  globalThis.window = {
    setTimeout,
    clearTimeout,
    matchMedia: () => ({ matches: false }),
    navigator: { connection: { saveData: false } },
  };
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      observerCb = cb;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  const trigger = (entries) => observerCb(entries);
  const setHidden = (hidden) => {
    globalThis.document.visibilityState = hidden ? "hidden" : "visible";
    listeners.get("visibilitychange")?.();
  };

  return Promise.resolve(run({ trigger, setHidden })).finally(() => {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.IntersectionObserver = prevIO;
  });
}

test("createViewportPlaybackCoordinator allows multiple visible videos up to maxConcurrent", async () => {
  await withMockDom(async ({ trigger, setHidden }) => {
    const coord = createViewportPlaybackCoordinator({ settleMs: 10, maxConcurrent: 2 });
    const states = {};
    const mk = (name, priority) => {
      const el = { dataset: {} };
      coord.register(el, {
        priority,
        minRatio: 0.2,
        onActive: (a) => {
          states[name] = a;
        },
      });
      return el;
    };

    const hero = mk("hero", 100);
    const v1 = mk("v1", 20);
    const v2 = mk("v2", 10);

    trigger([
      { target: hero, isIntersecting: true, intersectionRatio: 0.8 },
      { target: v1, isIntersecting: true, intersectionRatio: 0.7 },
      { target: v2, isIntersecting: true, intersectionRatio: 0.6 },
    ]);

    await new Promise((r) => setTimeout(r, 35));
    assert.deepEqual(states, { hero: true, v1: true, v2: false });

    // Tab hidden pauses everything immediately
    setHidden(true);
    assert.deepEqual(states, { hero: false, v1: false, v2: false });

    // Tab visible again resumes top 2
    setHidden(false);
    await new Promise((r) => setTimeout(r, 35));
    assert.deepEqual(states, { hero: true, v1: true, v2: false });

    coord.dispose();
  });
});

test("createViewportPlaybackCoordinator pauses videos leaving viewport and activates newly visible ones", async () => {
  await withMockDom(async ({ trigger }) => {
    const coord = createViewportPlaybackCoordinator({ settleMs: 10, maxConcurrent: 2 });
    const states = {};
    const mk = (name, priority) => {
      const el = { dataset: {} };
      coord.register(el, {
        priority,
        minRatio: 0.2,
        onActive: (a) => {
          states[name] = a;
        },
      });
      return el;
    };

    const a = mk("a", 50);
    const b = mk("b", 40);
    const c = mk("c", 30);

    trigger([
      { target: a, isIntersecting: true, intersectionRatio: 0.9 },
      { target: b, isIntersecting: true, intersectionRatio: 0.8 },
      { target: c, isIntersecting: true, intersectionRatio: 0.7 },
    ]);
    await new Promise((r) => setTimeout(r, 35));
    assert.deepEqual(states, { a: true, b: true, c: false });

    trigger([{ target: a, isIntersecting: false, intersectionRatio: 0 }]);
    await new Promise((r) => setTimeout(r, 35));
    assert.deepEqual(states, { a: false, b: true, c: true });

    coord.dispose();
  });
});
