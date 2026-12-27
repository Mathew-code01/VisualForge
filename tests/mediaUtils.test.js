import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVimeoEmbedUrl,
  extractVimeoId,
  filterProjects,
  formatDuration,
  getMediaPlatform,
  resolveVimeoId,
  sortProjects,
} from "../src/utils/media.js";

test("extractVimeoId handles numeric IDs and full Vimeo URLs", () => {
  assert.equal(extractVimeoId("123456789"), "123456789");
  assert.equal(extractVimeoId("https://vimeo.com/987654321"), "987654321");
  assert.equal(extractVimeoId("https://player.vimeo.com/video/456789123?h=abc"), "456789123");
  assert.equal(extractVimeoId("https://example.com/video.mp4"), "");
  assert.equal(extractVimeoId(""), "");
});

test("getMediaPlatform and resolveVimeoId detect provider accurately", () => {
  assert.equal(getMediaPlatform({ platform: "vimeo", resourceId: "111" }), "vimeo");
  assert.equal(getMediaPlatform({ url: "https://vimeo.com/222" }), "vimeo");
  assert.equal(getMediaPlatform({ platform: "publitio", url: "https://media.publit.io/file.mp4" }), "publitio");
  assert.equal(getMediaPlatform({}), "unknown");
  assert.equal(resolveVimeoId({ url: "https://vimeo.com/333444" }), "333444");
});

test("buildVimeoEmbedUrl configures ambient and full player parameters", () => {
  const ambient = buildVimeoEmbedUrl("12345", { ambient: true, autoplay: true });
  assert.match(ambient, /player\.vimeo\.com\/video\/12345/);
  assert.match(ambient, /background=1/);
  assert.match(ambient, /autoplay=1/);
  assert.match(ambient, /muted=1/);

  const full = buildVimeoEmbedUrl("12345", { ambient: false });
  assert.doesNotMatch(full, /background=1/);
  assert.match(full, /dnt=1/);
});

test("formatDuration formats positive durations and hides invalid values", () => {
  assert.equal(formatDuration(0), "");
  assert.equal(formatDuration(-5), "");
  assert.equal(formatDuration(65), "1:05");
  assert.equal(formatDuration(125.7), "2:05");
  assert.equal(formatDuration("bad"), "");
});

test("sortProjects and filterProjects handle category, search, featured, and oldest ordering", () => {
  const items = [
    { id: "a", title: "Alpha Campaign", category: "Commercial", createdAt: { seconds: 100 }, featured: false, tags: ["launch"] },
    { id: "b", title: "Beta Reel", category: "Sports", createdAt: { seconds: 300 }, featured: true, client: "Apex" },
    { id: "c", title: "Gamma Spot", category: "Commercial", createdAt: { seconds: 200 }, featured: false },
  ];

  assert.deepEqual(sortProjects(items, "newest").map((x) => x.id), ["b", "c", "a"]);
  assert.deepEqual(sortProjects(items, "oldest").map((x) => x.id), ["a", "c", "b"]);
  assert.deepEqual(sortProjects(items, "featured").map((x) => x.id), ["b", "c", "a"]);
  assert.deepEqual(sortProjects(items, "title").map((x) => x.id), ["a", "b", "c"]);

  assert.deepEqual(
    filterProjects(items, { category: "Commercial", sort: "newest" }).map((x) => x.id),
    ["c", "a"]
  );
  assert.deepEqual(
    filterProjects(items, { query: "apex" }).map((x) => x.id),
    ["b"]
  );
  assert.deepEqual(
    filterProjects(items, { query: "launch" }).map((x) => x.id),
    ["a"]
  );
});
