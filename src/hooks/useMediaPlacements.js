import { useEffect, useState } from "react";
import { apiUrl } from "../config/api.js";

export const DEFAULT_MEDIA_PLACEMENTS = {
  homeHero: { videoId: "", enabled: true },
  homeShowcase: { videoIds: [], enabled: true },
  homeSecondary: { videoId: "", enabled: true },
  servicesHero: { videoId: "", enabled: true },
  aboutFeature: { videoId: "", enabled: true },
  contactFeature: { videoId: "", enabled: true },
};

let cachedPlacements = null;
let inflightPlacements = null;

export function invalidateMediaPlacementsCache() {
  cachedPlacements = null;
  inflightPlacements = null;
}

export async function fetchMediaPlacements() {
  if (cachedPlacements) return cachedPlacements;
  if (inflightPlacements) return inflightPlacements;

  inflightPlacements = fetch(apiUrl("/api/media-placements"))
    .then(async (res) => {
      if (!res.ok) return DEFAULT_MEDIA_PLACEMENTS;
      const data = await res.json();
      const merged = { ...DEFAULT_MEDIA_PLACEMENTS, ...(data?.placements || {}) };
      cachedPlacements = merged;
      return merged;
    })
    .catch(() => DEFAULT_MEDIA_PLACEMENTS)
    .finally(() => {
      inflightPlacements = null;
    });

  return inflightPlacements;
}

export function resolvePlacedVideo(videos, placements, key, fallbackSection) {
  if (!Array.isArray(videos) || !videos.length) return null;

  const slot = placements?.[key];
  if (slot && slot.enabled === false) return null;

  if (slot?.videoId) {
    const match = videos.find((v) => v.id === slot.videoId);
    if (match) return match;
  }

  if (fallbackSection) {
    const sectionMatch = videos.find(
      (item) =>
        Array.isArray(item.placement) &&
        item.placement.some((p) => p?.section === fallbackSection && p?.position === "hero")
    );
    if (sectionMatch) return sectionMatch;
  }

  return videos.find((v) => v.featured) || videos[0] || null;
}

export function resolveShowcaseVideos(videos, placements, max = 6) {
  if (!Array.isArray(videos) || !videos.length) return [];

  const slot = placements?.homeShowcase;
  if (slot && slot.enabled === false) return [];

  if (Array.isArray(slot?.videoIds) && slot.videoIds.length > 0) {
    const mapped = slot.videoIds
      .map((id) => videos.find((v) => v.id === id))
      .filter(Boolean);
    if (mapped.length > 0) return mapped.slice(0, max);
  }

  return [...videos]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    .slice(0, max);
}

export default function useMediaPlacements() {
  const [placements, setPlacements] = useState(
    cachedPlacements || DEFAULT_MEDIA_PLACEMENTS
  );

  useEffect(() => {
    let active = true;
    fetchMediaPlacements().then((loaded) => {
      if (active) setPlacements(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return placements;
}
