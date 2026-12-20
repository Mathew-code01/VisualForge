import test from "node:test";
import assert from "node:assert/strict";
import { selectPublicVideos } from "../src/firebase/publicVideos.js";

test("selectPublicVideos rejects non-array input", () => {
  assert.deepEqual(selectPublicVideos(null, "home"), []);
  assert.deepEqual(selectPublicVideos({}, "home"), []);
});

test("only active videos are public; legacy records remain visible", () => {
  const videos = [
    { id: "legacy" },
    { id: "active", status: "active" },
    { id: "draft", status: "draft" },
    { id: "archived", status: "archived" },
  ];

  assert.deepEqual(
    selectPublicVideos(videos, "home").map(({ id }) => id),
    ["legacy", "active"]
  );
});

test("explicit page visibility is enforced when at least one page is enabled", () => {
  const videos = [
    { id: "home-on", status: "active", pageVisibility: { home: true, work: false } },
    { id: "work-only", status: "active", pageVisibility: { home: false, work: true } },
    { id: "other-only", status: "active", pageVisibility: { about: true } },
    { id: "legacy", status: "active" },
  ];

  assert.deepEqual(
    selectPublicVideos(videos, "home").map(({ id }) => id),
    ["home-on", "other-only", "legacy"]
  );
  assert.deepEqual(
    selectPublicVideos(videos, "work").map(({ id }) => id),
    ["work-only", "other-only", "legacy"]
  );
});

test("active videos with all-false default pageVisibility remain visible on home and work", () => {
  const defaultUploaded = {
    id: "publitio-1",
    status: "active",
    pageVisibility: { home: false, about: false, services: false, insights: false, work: false },
  };

  assert.deepEqual(selectPublicVideos([defaultUploaded], "work").map(({ id }) => id), ["publitio-1"]);
  assert.deepEqual(selectPublicVideos([defaultUploaded], "home").map(({ id }) => id), ["publitio-1"]);
  assert.deepEqual(selectPublicVideos([defaultUploaded], "insights"), []);
});

test("status matching is case-insensitive and visibility must be literal true", () => {
  const videos = [
    { id: "uppercase", status: "ACTIVE", pageVisibility: { work: true } },
    { id: "truthy", status: "active", pageVisibility: { work: 1, home: true } },
  ];

  assert.deepEqual(
    selectPublicVideos(videos, "work").map(({ id }) => id),
    ["uppercase"]
  );
});
