import admin, { db as defaultDb } from "../firebaseAdmin.js";

const DOC_ID = "mediaPlacements";
const SINGLE_KEYS = [
  "homeHero",
  "homeSecondary",
  "servicesHero",
  "aboutFeature",
  "contactFeature",
];

export const EMPTY_PLACEMENTS = {
  homeHero: { videoId: "", enabled: true },
  homeShowcase: { videoIds: [], enabled: true },
  homeSecondary: { videoId: "", enabled: true },
  servicesHero: { videoId: "", enabled: true },
  aboutFeature: { videoId: "", enabled: true },
  contactFeature: { videoId: "", enabled: true },
};

export function validateMediaPlacements(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Placements payload must be an object." };
  }

  const sanitized = {};

  for (const key of SINGLE_KEYS) {
    if (body[key] === undefined) continue;
    const entry = body[key];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, error: `Placement "${key}" must be an object.` };
    }
    const videoId = typeof entry.videoId === "string" ? entry.videoId.trim().slice(0, 128) : "";
    sanitized[key] = {
      videoId,
      enabled: entry.enabled !== false,
    };
  }

  if (body.homeShowcase !== undefined) {
    const entry = body.homeShowcase;
    if (!entry || typeof entry !== "object" || !Array.isArray(entry.videoIds)) {
      return { ok: false, error: 'Placement "homeShowcase" must include a videoIds array.' };
    }
    const uniqueIds = Array.from(
      new Set(
        entry.videoIds
          .filter((id) => typeof id === "string")
          .map((id) => id.trim().slice(0, 128))
          .filter(Boolean)
      )
    ).slice(0, 8);

    sanitized.homeShowcase = {
      videoIds: uniqueIds,
      enabled: entry.enabled !== false,
    };
  }

  return { ok: true, data: sanitized };
}

export function createMediaPlacementsHandlers({ db = defaultDb } = {}) {
  async function getPlacements(_req, res) {
    if (!db) {
      return res.json({ success: true, placements: EMPTY_PLACEMENTS, source: "defaults" });
    }

    try {
      const snap = await db.collection("siteContent").doc(DOC_ID).get();
      if (!snap.exists) {
        return res.json({ success: true, placements: EMPTY_PLACEMENTS, source: "defaults" });
      }
      const data = snap.data() || {};
      return res.json({
        success: true,
        placements: {
          ...EMPTY_PLACEMENTS,
          ...data,
        },
        source: "firestore",
      });
    } catch (err) {
      console.error("Failed to fetch media placements:", err.message);
      return res.json({ success: true, placements: EMPTY_PLACEMENTS, source: "defaults" });
    }
  }

  async function updatePlacements(req, res) {
    if (!db) {
      return res.status(503).json({ success: false, error: "Database is not configured." });
    }

    const parsed = validateMediaPlacements(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, error: parsed.error });
    }

    try {
      await db
        .collection("siteContent")
        .doc(DOC_ID)
        .set(
          {
            ...parsed.data,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedBy: req.user?.uid || "admin",
          },
          { merge: true }
        );

      return res.json({
        success: true,
        placements: {
          ...EMPTY_PLACEMENTS,
          ...parsed.data,
        },
      });
    } catch (err) {
      console.error("Failed to save media placements:", err.message);
      return res.status(500).json({ success: false, error: "Could not save media placements." });
    }
  }

  return { getPlacements, updatePlacements };
}
