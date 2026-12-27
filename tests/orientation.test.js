import test from "node:test";
import assert from "node:assert/strict";
import {
  describeFormat, getAspectCss, getAspectRatio, getOrientation, parseResolution, ratioToOrientation,
} from "../src/utils/orientation.js";
import { filterProjects } from "../src/utils/media.js";

test("parseResolution reads the formats the upload form records", () => {
  assert.deepEqual(parseResolution("1080x1920"), { width: 1080, height: 1920 });
  assert.deepEqual(parseResolution("1920 × 1080"), { width: 1920, height: 1080 });
  assert.equal(parseResolution("4K"), null);
  assert.equal(parseResolution("N/A"), null);
  assert.equal(parseResolution(undefined), null);
});

test("portrait is detected from the resolution string (the delivered 1080x1920 files)", () => {
  assert.equal(getOrientation({ resolution: "1080x1920" }), "portrait");
  assert.equal(getAspectCss({ resolution: "1080x1920" }), "9 / 16");
  assert.equal(describeFormat({ resolution: "1080x1920" }), "Vertical");
});

test("landscape is detected from 1920x1080 and is the default for legacy films", () => {
  assert.equal(getOrientation({ resolution: "1920x1080" }), "landscape");
  assert.equal(getOrientation({}), "landscape");
  assert.equal(getOrientation({ resolution: "1080p" }), "landscape");
  assert.equal(getOrientation(null), "landscape");
  assert.equal(getAspectCss({}), "16 / 9");
});

test("measured width/height and aspectRatio outrank the resolution string", () => {
  assert.equal(getOrientation({ width: 1080, height: 1920, resolution: "1920x1080" }), "portrait");
  assert.equal(getOrientation({ aspectRatio: 0.5625, resolution: "1920x1080" }), "portrait");
});

test("an explicit admin orientation wins, with a sensible ratio", () => {
  assert.equal(getOrientation({ orientation: "portrait", resolution: "1920x1080" }), "portrait");
  assert.equal(getAspectRatio({ orientation: "portrait", resolution: "1920x1080" }), 9 / 16);
  assert.equal(getAspectRatio({ orientation: "square" }), 1);
  assert.equal(getOrientation({ orientation: "bogus", resolution: "1080x1920" }), "portrait");
});

test("square and odd ratios", () => {
  assert.equal(ratioToOrientation(1), "square");
  assert.equal(getAspectCss({ width: 1080, height: 1350 }), "4 / 5");
  assert.match(getAspectCss({ width: 1000, height: 1700 }), /^0\.5882 \/ 1$/);
});

test("filterProjects can filter by format without disturbing other filters", () => {
  const list = [
    { id: "a", title: "A", category: "Ad", resolution: "1080x1920" },
    { id: "b", title: "B", category: "Ad", resolution: "1920x1080" },
    { id: "c", title: "C", category: "Film" },
  ];
  assert.deepEqual(filterProjects(list, { format: "portrait" }).map((p) => p.id), ["a"]);
  assert.deepEqual(filterProjects(list, { format: "landscape" }).map((p) => p.id).sort(), ["b", "c"]);
  assert.equal(filterProjects(list, { format: "all" }).length, 3);
  assert.deepEqual(filterProjects(list, { format: "landscape", category: "Ad" }).map((p) => p.id), ["b"]);
});
