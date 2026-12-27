import test from "node:test";
import assert from "node:assert/strict";
import { validateMediaPlacements } from "../server/functions/mediaPlacements.js";
import { resolvePlacedVideo, resolveShowcaseVideos } from "../src/hooks/useMediaPlacements.js";

test("validateMediaPlacements sanitizes single and showcase slots", () => {
  assert.equal(validateMediaPlacements(null).ok, false);
  assert.equal(validateMediaPlacements({ homeShowcase: { videoIds: "bad" } }).ok, false);

  const valid = validateMediaPlacements({
    homeHero: { videoId: "  vid-1  ", enabled: true },
    aboutFeature: { videoId: "", enabled: false },
    homeShowcase: { videoIds: ["vid-2", "vid-2", "vid-3", ""], enabled: true },
  });

  assert.equal(valid.ok, true);
  assert.equal(valid.data.homeHero.videoId, "vid-1");
  assert.equal(valid.data.aboutFeature.enabled, false);
  assert.deepEqual(valid.data.homeShowcase.videoIds, ["vid-2", "vid-3"]);
});

test("resolvePlacedVideo honors explicit assignment, enabled toggle, and fallback", () => {
  const videos = [
    { id: "v1", title: "One", featured: false },
    { id: "v2", title: "Two", featured: true },
    { id: "v3", title: "Three", placement: [{ section: "home", position: "hero" }] },
  ];

  // Explicit admin choice wins
  assert.equal(
    resolvePlacedVideo(videos, { homeHero: { videoId: "v1", enabled: true } }, "homeHero", "home")?.id,
    "v1"
  );

  // Disabled section returns null
  assert.equal(
    resolvePlacedVideo(videos, { homeHero: { videoId: "v1", enabled: false } }, "homeHero", "home"),
    null
  );

  // Empty assignment falls back to legacy placement or featured
  assert.equal(resolvePlacedVideo(videos, {}, "homeHero", "home")?.id, "v3");
  assert.equal(resolvePlacedVideo(videos, {}, "aboutFeature")?.id, "v2");
});

test("resolveShowcaseVideos preserves admin order and falls back to featured", () => {
  const videos = [
    { id: "v1", featured: false },
    { id: "v2", featured: true },
    { id: "v3", featured: false },
  ];

  assert.deepEqual(
    resolveShowcaseVideos(videos, { homeShowcase: { videoIds: ["v3", "v1"], enabled: true } }).map((v) => v.id),
    ["v3", "v1"]
  );
  assert.deepEqual(resolveShowcaseVideos(videos, { homeShowcase: { videoIds: [], enabled: false } }), []);
  assert.equal(resolveShowcaseVideos(videos, {}, 2)[0].id, "v2");
});
