import test from "node:test";
import assert from "node:assert/strict";
import {
  PROJECT_LIBRARY, findLibraryEntry, libraryPrefill, normalizeFileKey,
} from "../src/data/projectLibrary.js";

// The 13 filenames exactly as delivered (00-VIDEO-INVENTORY-REPORT.txt).
const DELIVERED = [
  "Helicode.mp4", "NIBF 2.mp4", "OptimAI.mp4", "Baby Diary Insta.mp4", "Celebrationsng.mp4",
  "Missed-Call Text-Back.mp4", "Video Documentary ad 1.mp4", "BRAND INTRO EXPET HUB.mp4",
  "Video Ad 2.mp4", "VIDEO AD 4(1).mp4", "VIDEO AD 4.mp4", "We hold a hand Ad.mp4", "Zidex Tech.mp4",
];

test("every delivered file maps to exactly one library entry", () => {
  const ids = DELIVERED.map((f) => findLibraryEntry(f)?.vf);
  assert.ok(ids.every(Boolean), `unmatched: ${DELIVERED.filter((f) => !findLibraryEntry(f))}`);
  assert.equal(new Set(ids).size, 13);
});

test("matching ignores case, extension and punctuation but keeps VIDEO AD 4 and VIDEO AD 4(1) distinct", () => {
  assert.equal(findLibraryEntry("optimai.MP4").vf, "VF-003");
  assert.equal(findLibraryEntry("zidex tech.mov").vf, "VF-013");
  assert.notEqual(normalizeFileKey("VIDEO AD 4(1).mp4"), normalizeFileKey("VIDEO AD 4.mp4"));
  assert.equal(findLibraryEntry("VIDEO AD 4(1).mp4").vf, "VF-010");
  assert.equal(findLibraryEntry("VIDEO AD 4.mp4").vf, "VF-011");
  assert.equal(findLibraryEntry("something else.mp4"), null);
});

test("the duplicate is flagged, hidden from every page, and never prefilled as publishable", () => {
  const dup = libraryPrefill(findLibraryEntry("VIDEO AD 4.mp4"));
  assert.equal(dup.duplicateOf, "VF-010");
  assert.ok(Object.values(dup.pageVisibility).every((v) => v === false));
  assert.match(dup.review.join(" "), /DO NOT PUBLISH/);
});

test("entries are well formed", () => {
  const categories = new Set(["Video Editing","Corporate","Commercial","Motivational","Sports","Social Media Content","Promotional Video","Motion Design","Explainer","Event Promo","Documentary"]);
  for (const e of PROJECT_LIBRARY) {
    assert.match(e.accent, /^#[0-9a-f]{6}$/i, e.vf);
    assert.ok(["landscape", "portrait"].includes(e.orientation), e.vf);
    assert.ok(categories.has(e.category), `${e.vf}: ${e.category}`);
    assert.ok(["flagship", "selected", "social", "archive"].includes(e.tier), e.vf);
    assert.ok(e.title.length > 3, e.vf);
  }
});

test("prefill carries suggested visibility and does not mutate the library", () => {
  const entry = findLibraryEntry("OptimAI.mp4");
  const a = libraryPrefill(entry);
  assert.equal(a.pageVisibility.work, true);
  assert.equal(a.featured, true);
  a.tags.push("x"); a.pageVisibility.work = false;
  assert.equal(libraryPrefill(entry).pageVisibility.work, true);
  assert.ok(!entry.tags.includes("x"));
});
