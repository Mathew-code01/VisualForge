/**
 * Pure navigation helpers for the film archive.
 *
 * These work on the already-filtered, already-sorted public list so the
 * visibility rules in `selectPublicVideos` remain the single source of truth.
 */

/**
 * Position of a film inside the archive plus its neighbours.
 * The archive loops, so a visitor never reaches a dead end: the film after the
 * last one is the first. With a single film there are no neighbours.
 */
export function getArchivePosition(list, id) {
  const films = Array.isArray(list) ? list : [];
  const index = films.findIndex((item) => item?.id === id);
  const total = films.length;

  if (index === -1) {
    return { index: -1, total, prev: null, next: null };
  }
  if (total < 2) {
    return { index, total, prev: null, next: null };
  }

  return {
    index,
    total,
    prev: films[(index - 1 + total) % total],
    next: films[(index + 1) % total],
  };
}

function normaliseTags(project) {
  if (!Array.isArray(project?.tags)) return [];
  return project.tags
    .map((tag) => String(tag || "").trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Films similar to `current`: a shared category counts most, each shared tag
 * adds weight, and list order (newest first) breaks ties.
 *
 * `exclude` lists ids that are already shown elsewhere on the page (such as the
 * previous/next cards). They are only used as a last resort when there would
 * otherwise be too few films to fill the row.
 */
export function getRelatedProjects(list, current, { limit = 3, exclude = [] } = {}) {
  const films = Array.isArray(list) ? list : [];
  if (!current) return [];

  const currentCategory = String(current.category || "").trim().toLowerCase();
  const currentTags = new Set(normaliseTags(current));

  const scored = films
    .filter((item) => item && item.id !== current.id)
    .map((item, order) => {
      const category = String(item.category || "").trim().toLowerCase();
      const sharedTags = normaliseTags(item).filter((tag) => currentTags.has(tag)).length;
      const score = (currentCategory && category === currentCategory ? 3 : 0) + sharedTags * 2;
      return { item, score, order };
    })
    .sort((a, b) => b.score - a.score || a.order - b.order);

  const skip = new Set(exclude);
  const preferred = scored.filter(({ item }) => !skip.has(item.id));
  const fallback = scored.filter(({ item }) => skip.has(item.id));

  return [...preferred, ...fallback].slice(0, limit).map(({ item }) => item);
}
