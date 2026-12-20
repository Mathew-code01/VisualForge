import test from "node:test";
import assert from "node:assert/strict";
import {
  getArchivePosition,
  getRelatedProjects,
} from "../src/utils/projectNavigation.js";

const films = [
  { id: "a", title: "A", category: "Wedding", tags: ["Cinematic", "Drone"] },
  { id: "b", title: "B", category: "Corporate", tags: [] },
  { id: "c", title: "C", category: "Wedding", tags: ["cinematic"] },
  { id: "d", title: "D", category: "Music Video", tags: ["Drone"] },
  { id: "e", title: "E", category: "Corporate" },
];

test("getArchivePosition returns real neighbours for a film in the middle", () => {
  const pos = getArchivePosition(films, "c");
  assert.equal(pos.index, 2);
  assert.equal(pos.total, 5);
  assert.equal(pos.prev.id, "b");
  assert.equal(pos.next.id, "d");
});

test("getArchivePosition regression: previous is not always empty", () => {
  // The old page built [target, ...others] and called findIndex on it, so the
  // index was always 0 and "Previous" could never appear.
  const pos = getArchivePosition(films, "d");
  assert.notEqual(pos.prev, null);
  assert.equal(pos.prev.id, "c");
});

test("getArchivePosition loops at both ends of the archive", () => {
  assert.equal(getArchivePosition(films, "a").prev.id, "e");
  assert.equal(getArchivePosition(films, "e").next.id, "a");
});

test("getArchivePosition handles a single film, an unknown id and bad input", () => {
  const single = getArchivePosition([films[0]], "a");
  assert.deepEqual([single.index, single.prev, single.next], [0, null, null]);

  const missing = getArchivePosition(films, "zzz");
  assert.deepEqual([missing.index, missing.prev, missing.next], [-1, null, null]);

  assert.equal(getArchivePosition(undefined, "a").total, 0);
});

test("getRelatedProjects ranks same category and shared tags first", () => {
  const related = getRelatedProjects(films, films[0], { limit: 3 });
  // c: same category (3) + shared tag, case-insensitive (2) = 5
  // d: shares "drone" (2). b/e: no overlap (0).
  assert.deepEqual(related.map((f) => f.id), ["c", "d", "b"]);
});

test("getRelatedProjects never returns the current film and respects limit", () => {
  const related = getRelatedProjects(films, films[1], { limit: 2 });
  assert.equal(related.length, 2);
  assert.ok(related.every((f) => f.id !== "b"));
  assert.equal(related[0].id, "e"); // only other Corporate film
});

test("getRelatedProjects avoids already-shown films but falls back when short", () => {
  const avoided = getRelatedProjects(films, films[0], { limit: 3, exclude: ["c"] });
  assert.deepEqual(avoided.map((f) => f.id), ["d", "b", "e"]);

  const tiny = [films[0], films[1]];
  const fallback = getRelatedProjects(tiny, films[0], { limit: 3, exclude: ["b"] });
  assert.deepEqual(fallback.map((f) => f.id), ["b"]);
});

test("getRelatedProjects tolerates missing data", () => {
  assert.deepEqual(getRelatedProjects(null, films[0]), []);
  assert.deepEqual(getRelatedProjects(films, null), []);
  assert.deepEqual(getRelatedProjects([{ id: "x" }], { id: "y" }).map((f) => f.id), ["x"]);
});
