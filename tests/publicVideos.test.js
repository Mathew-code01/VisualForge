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
    ["legacy", "active"],
  );
});

test("explicit page visibility is enforced while unspecified legacy visibility is preserved", () => {
  const videos = [
    { id: "home-on", status: "active", pageVisibility: { home: true } },
    { id: "home-off", status: "active", pageVisibility: { home: false } },
    { id: "other-only", status: "active", pageVisibility: { about: true } },
    { id: "legacy", status: "active" },
  ];

  assert.deepEqual(
    selectPublicVideos(videos, "home").map(({ id }) => id),
    ["home-on", "other-only", "legacy"],
  );
});

test("status matching is case-insensitive but visibility must be literal true", () => {
  const videos = [
    { id: "uppercase", status: "ACTIVE", pageVisibility: { work: true } },
    { id: "truthy", status: "active", pageVisibility: { work: 1 } },
  ];

  assert.deepEqual(
    selectPublicVideos(videos, "work").map(({ id }) => id),
    ["uppercase"],
  );
});
