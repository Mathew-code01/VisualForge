import admin, { db as defaultDb } from "../firebaseAdmin.js";
import { createRequestCache } from "../utils/requestCache.js";
import { isTransientGoogleError, structuredError } from "../utils/serviceError.js";

const CONTENT_DOC = "main";
const contentCache = createRequestCache({ ttlMs: 60_000, maxEntries: 20 });

export function validateSiteContent(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Content payload must be an object." };
  }

  const allowedSections = ["home", "services", "about", "contact", "seo"];
  const sanitized = {};

  for (const key of allowedSections) {
    if (body[key] === undefined) continue;

    if (key === "services") {
      if (!Array.isArray(body.services) || body.services.length > 12) {
        return { ok: false, error: "Services must be an array of up to 12 items." };
      }
      sanitized.services = body.services.map((item, idx) => ({
        id: String(item?.id || `service-${idx + 1}`).slice(0, 64),
        number: String(item?.number || String(idx + 1).padStart(2, "0")).slice(0, 8),
        name: String(item?.name || "").trim().slice(0, 120),
        summary: String(item?.summary || "").trim().slice(0, 400),
        includes: Array.isArray(item?.includes)
          ? item.includes.map((entry) => String(entry || "").trim()).filter(Boolean).slice(0, 8)
          : [],
        workCategory: String(item?.workCategory || "").trim().slice(0, 80),
      }));
      continue;
    }

    if (!body[key] || typeof body[key] !== "object" || Array.isArray(body[key])) {
      return { ok: false, error: `Section "${key}" must be an object.` };
    }

    const section = {};
    for (const [field, value] of Object.entries(body[key])) {
      if (typeof value === "string") {
        section[field] = value.trim().slice(0, 2000);
      }
    }
    sanitized[key] = section;
  }

  return { ok: true, data: sanitized };
}

export function createContentHandlers({ db = defaultDb } = {}) {
  const cacheKey = "content:main";
  async function getContent(_req, res) {
    if (!db) {
      return res.json({ success: true, content: null, source: "defaults" });
    }

    const cached = contentCache.get(cacheKey);
    if (cached) return res.json(cached);

    try {
      const payload = await contentCache.dedupe(cacheKey, async () => {
        const snap = await db.collection("siteContent").doc(CONTENT_DOC).get();
        if (!snap.exists) {
          return { success: true, content: null, source: "defaults" };
        }
        return { success: true, content: snap.data(), source: "firestore" };
      });
      contentCache.set(cacheKey, payload);
      return res.json(payload);
    } catch (err) {
      console.error(
        "[content] Fetch failed:",
        structuredError(err, { operation: "get.siteContent.main" })
      );
      if (isTransientGoogleError(err)) {
        return res.status(503).json({
          success: false,
          error: "Site content is temporarily unavailable.",
          code: "CONTENT_TEMPORARILY_UNAVAILABLE",
          retryable: true,
        });
      }
      return res.status(500).json({
        success: false,
        error: "Could not load site content.",
        code: "CONTENT_LOAD_FAILED",
        retryable: false,
      });
    }
  }

  async function updateContent(req, res) {
    if (!db) {
      return res.status(503).json({ success: false, error: "Database is not configured." });
    }

    const parsed = validateSiteContent(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, error: parsed.error });
    }

    try {
      await db
        .collection("siteContent")
        .doc(CONTENT_DOC)
        .set(
          {
            ...parsed.data,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedBy: req.user?.uid || "admin",
          },
          { merge: true }
        );

      contentCache.invalidate(cacheKey);
      return res.json({ success: true, content: parsed.data });
    } catch (err) {
      console.error("Failed to save site content:", err.message);
      return res.status(500).json({ success: false, error: "Could not save site content." });
    }
  }

  return { getContent, updateContent };
}
