import test from "node:test";
import assert from "node:assert/strict";
import { buildShowcaseRows } from "../src/utils/showcaseLayout.js";

test("buildShowcaseRows deduplicates videos and handles empty input", () => {
  assert.deepEqual(buildShowcaseRows([]), []);
  const duped = [
    { id: "l1", orientation: "landscape" },
    { id: "l1", orientation: "landscape" },
    { id: "p1", orientation: "portrait" },
  ];
  const rows = buildShowcaseRows(duped);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "pair-mixed");
  assert.equal(rows[0].items.length, 2);
});

test("buildShowcaseRows balances 3 landscape + 2 portrait with no orphaned portrait", () => {
  const videos = [
    { id: "l1", orientation: "landscape" },
    { id: "l2", orientation: "landscape" },
    { id: "l3", orientation: "landscape" },
    { id: "p1", orientation: "portrait" },
    { id: "p2", orientation: "portrait" },
  ];
  const rows = buildShowcaseRows(videos);
  assert.deepEqual(
    rows.map((r) => [r.type, r.items.map((v) => v.id)]),
    [
      ["feature-landscape", ["l1"]],
      ["pair-landscape", ["l2", "l3"]],
      ["duo-portrait", ["p1", "p2"]],
    ]
  );
});

test("buildShowcaseRows pairs a single trailing portrait with an editorial archive note", () => {
  const videos = [
    { id: "p1", orientation: "portrait" },
  ];
  const rows = buildShowcaseRows(videos);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "feature-with-note");
  assert.equal(rows[0].items[0].id, "p1");
});

test("buildShowcaseRows groups 3 portraits into a balanced trio", () => {
  const videos = [
    { id: "p1", orientation: "portrait" },
    { id: "p2", orientation: "portrait" },
    { id: "p3", orientation: "portrait" },
  ];
  const rows = buildShowcaseRows(videos);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "trio-portrait");
  assert.equal(rows[0].items.length, 3);
});

test("buildShowcaseRows balances 4 landscape + 2 portrait cleanly", () => {
  const videos = [
    { id: "l1", orientation: "landscape" },
    { id: "l2", orientation: "landscape" },
    { id: "l3", orientation: "landscape" },
    { id: "l4", orientation: "landscape" },
    { id: "p1", orientation: "portrait" },
    { id: "p2", orientation: "portrait" },
  ];
  const rows = buildShowcaseRows(videos);
  const allIds = rows.flatMap((r) => r.items.map((v) => v.id));
  assert.equal(allIds.length, 6);
  assert.ok(rows.every((r) => r.type !== "feature-with-note"));
});
