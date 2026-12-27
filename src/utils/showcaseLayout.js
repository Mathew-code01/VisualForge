import { getOrientation } from "./orientation.js";

/**
 * Groups videos into balanced editorial rows so portrait and landscape films
 * preserve their native aspect ratios and a single vertical film is never left
 * isolated in an awkward trailing row.
 *
 * Row types:
 * - "feature-landscape": 1 full-width widescreen centerpiece
 * - "pair-landscape": 2 widescreen films side-by-side
 * - "pair-mixed": 1 widescreen film + 1 portrait film (in studio device frame)
 * - "duo-portrait": 2 portrait films balanced side-by-side
 * - "trio-portrait": 3 portrait films balanced together
 * - "feature-with-note": 1 portrait film paired with an editorial archive callout
 */
export function buildShowcaseRows(videos = []) {
  const seen = new Set();
  const unique = [];
  for (const video of videos) {
    if (!video || !video.id || seen.has(video.id)) continue;
    seen.add(video.id);
    unique.push(video);
  }

  if (unique.length === 0) return [];

  const landscapes = [];
  const portraits = [];
  for (const video of unique) {
    const orientation = getOrientation(video);
    if (orientation === "portrait") {
      portraits.push(video);
    } else {
      landscapes.push(video);
    }
  }

  const rows = [];

  // Lead with a wide landscape feature when we have at least one landscape film
  // and either an odd number of landscapes or enough variety for an editorial rhythm.
  if (landscapes.length >= 1 && portraits.length >= 1) {
    // Pair the first landscape and first portrait together ONLY if we have more left,
    // or if that's the entire collection.
    const lQueue = [...landscapes];
    const pQueue = [...portraits];

    if (lQueue.length === 1 && pQueue.length === 1) {
      rows.push({
        type: "pair-mixed",
        reverse: false,
        items: [lQueue.shift(), pQueue.shift()],
      });
    } else if (lQueue.length >= 2 && pQueue.length === 2) {
      if (lQueue.length % 2 === 1) {
        // Odd landscapes (e.g., 3L + 2P): lead wide feature + landscape pairs + balanced vertical duo.
        rows.push({ type: "feature-landscape", items: [lQueue.shift()] });
        while (lQueue.length >= 2) {
          rows.push({ type: "pair-landscape", items: [lQueue.shift(), lQueue.shift()] });
        }
        rows.push({ type: "duo-portrait", items: [pQueue.shift(), pQueue.shift()] });
      } else {
        // Even landscapes (e.g., 2L + 2P or 4L + 2P): alternate mixed editorial pairs and landscape pairs.
        rows.push({
          type: "pair-mixed",
          reverse: false,
          items: [lQueue.shift(), pQueue.shift()],
        });
        while (lQueue.length > 1) {
          rows.push({ type: "pair-landscape", items: [lQueue.shift(), lQueue.shift()] });
        }
        rows.push({
          type: "pair-mixed",
          reverse: true,
          items: [lQueue.shift(), pQueue.shift()],
        });
      }
    } else {
      // General balanced packing: avoid ever ending with a lonely portrait.
      let flip = false;
      while (lQueue.length > 0 && pQueue.length > 0) {
        if (pQueue.length === 3 && lQueue.length === 0) break;
        if (pQueue.length >= 2 && lQueue.length === 1) {
          rows.push({ type: "feature-landscape", items: [lQueue.shift()] });
          break;
        }
        if (pQueue.length === 2 && lQueue.length >= 2 && rows.length === 0) {
          rows.push({ type: "pair-landscape", items: [lQueue.shift(), lQueue.shift()] });
          break;
        }
        rows.push({
          type: "pair-mixed",
          reverse: flip,
          items: [lQueue.shift(), pQueue.shift()],
        });
        flip = !flip;
      }

      while (lQueue.length >= 2) {
        rows.push({ type: "pair-landscape", items: [lQueue.shift(), lQueue.shift()] });
      }
      if (lQueue.length === 1) {
        rows.push({ type: "feature-landscape", items: [lQueue.shift()] });
      }
    }

    // Drain any remaining portraits in balanced groups of 3 or 2.
    const remaining = pQueue;
    while (remaining.length > 0) {
      if (remaining.length === 3) {
        rows.push({ type: "trio-portrait", items: [remaining.shift(), remaining.shift(), remaining.shift()] });
      } else if (remaining.length >= 2) {
        rows.push({ type: "duo-portrait", items: [remaining.shift(), remaining.shift()] });
      } else {
        rows.push({ type: "feature-with-note", items: [remaining.shift()] });
      }
    }

    return rows;
  }

  // Only landscape films
  if (landscapes.length > 0) {
    const lQueue = [...landscapes];
    if (lQueue.length % 2 === 1) {
      rows.push({ type: "feature-landscape", items: [lQueue.shift()] });
    }
    while (lQueue.length >= 2) {
      rows.push({ type: "pair-landscape", items: [lQueue.shift(), lQueue.shift()] });
    }
    return rows;
  }

  // Only portrait films
  const pQueue = [...portraits];
  while (pQueue.length > 0) {
    if (pQueue.length === 3) {
      rows.push({ type: "trio-portrait", items: [pQueue.shift(), pQueue.shift(), pQueue.shift()] });
    } else if (pQueue.length >= 2) {
      rows.push({ type: "duo-portrait", items: [pQueue.shift(), pQueue.shift()] });
    } else {
      rows.push({ type: "feature-with-note", items: [pQueue.shift()] });
    }
  }

  return rows;
}
