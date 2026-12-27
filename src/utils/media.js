/**
 * Pure media & project formatting helpers shared across public discovery,
 * project detail playback, and the admin library.
 */

import { getOrientation } from "./orientation.js";

export function extractVimeoId(urlOrId) {
  if (!urlOrId) return "";
  const raw = String(urlOrId).trim();
  if (/^\d+$/.test(raw)) return raw;
  const match = raw.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)/i);
  return match ? match[1] : "";
}

export function getMediaPlatform(project) {
  if (!project) return "unknown";
  const platform = String(project.platform || "").toLowerCase();
  if (platform === "vimeo" || String(project.url || "").includes("vimeo.com")) {
    return "vimeo";
  }
  if (platform === "publitio" || project.url) {
    return "publitio";
  }
  return "unknown";
}

export function resolveVimeoId(project) {
  if (!project) return "";
  return extractVimeoId(project.resourceId) || extractVimeoId(project.url);
}

export function buildVimeoEmbedUrl(vimeoId, { ambient = false, autoplay = false } = {}) {
  if (!vimeoId) return "";
  const params = new URLSearchParams({
    badge: "0",
    autopause: "0",
    dnt: "1",
  });
  if (ambient) {
    params.set("background", "1");
    params.set("autoplay", autoplay ? "1" : "0");
    params.set("muted", "1");
    params.set("loop", "1");
    params.set("title", "0");
    params.set("byline", "0");
    params.set("portrait", "0");
  }
  return `https://player.vimeo.com/video/${vimeoId}?${params.toString()}`;
}

export function formatDuration(duration) {
  const seconds = Number(duration);
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function getProjectTimestamp(project) {
  if (!project) return 0;
  if (typeof project.createdAt?.seconds === "number") return project.createdAt.seconds;
  if (typeof project.createdAt === "number") return project.createdAt;
  const year = Number(project.year);
  if (Number.isFinite(year) && year > 0) return year;
  const order = Number(project.order);
  return Number.isFinite(order) ? order : 0;
}

export function sortProjects(projects, sortOrder = "newest") {
  const list = Array.isArray(projects) ? [...projects] : [];
  if (sortOrder === "oldest") {
    return list.sort((a, b) => getProjectTimestamp(a) - getProjectTimestamp(b));
  }
  if (sortOrder === "title") {
    return list.sort((a, b) => String(a?.title || "").localeCompare(String(b?.title || "")));
  }
  if (sortOrder === "featured") {
    return list.sort((a, b) => {
      const featDiff = Number(Boolean(b?.featured)) - Number(Boolean(a?.featured));
      if (featDiff !== 0) return featDiff;
      const orderDiff = Number(a?.order || 0) - Number(b?.order || 0);
      if (orderDiff !== 0) return orderDiff;
      return getProjectTimestamp(b) - getProjectTimestamp(a);
    });
  }
  return list.sort((a, b) => getProjectTimestamp(b) - getProjectTimestamp(a));
}

export function filterProjects(projects, { category = "All", query = "", sort = "newest", format = "all" } = {}) {
  const list = Array.isArray(projects) ? projects : [];
  const normalizedQuery = String(query || "").trim().toLocaleLowerCase();

  const matching = list.filter((project) => {
    const matchesCategory = category === "All" || project?.category === category;
    if (!matchesCategory) return false;
    if (format !== "all" && getOrientation(project) !== format) return false;
    if (!normalizedQuery) return true;

    const tags = Array.isArray(project?.tags) ? project.tags.join(" ") : "";
    const searchable = [
      project?.title,
      project?.client,
      project?.clientName,
      project?.category,
      project?.description,
      tags,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();

    return searchable.includes(normalizedQuery);
  });

  return sortProjects(matching, sort);
}
