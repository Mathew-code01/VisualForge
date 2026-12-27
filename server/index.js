import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import crypto from "crypto";
import os from "node:os";
import path from "path";
import { fileURLToPath } from "url";

import { db } from "./firebaseAdmin.js";
import getPublitioUsage from "./functions/getPublitioUsage.js";
import uploadPublitio from "./functions/uploadPublitio.js";
import deletePublitio from "./functions/deletePublitio.js";
import getVimeoUsage from "./functions/getVimeoUsage.js";
import uploadVimeo from "./functions/uploadVimeo.js";
import deleteVimeo from "./functions/deleteVimeo.js";
import contactHandler from "./functions/contact.js";
import { createEnquiriesHandlers } from "./functions/enquiries.js";
import { createContentHandlers } from "./functions/content.js";
import { createMediaPlacementsHandlers } from "./functions/mediaPlacements.js";
import { createPublitioLibraryHandlers } from "./functions/publitioLibrary.js";
import { createArchiveBackupHandlers } from "./functions/archiveBackups.js";
import { checkAdmin } from "./middleware/auth.js";

dotenv.config();

const allowedVideoTypes = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);
const MAX_ARCHIVE_UPLOAD_BYTES = 625 * 1024 * 1024 * 1024;
const ARCHIVE_REQUEST_TIMEOUT_MS = 6 * 60 * 60 * 1000;

export function createApp({
  authMiddleware = checkAdmin,
  contact = contactHandler,
  publitioUsage = getPublitioUsage,
  publitioUpload = uploadPublitio,
  publitioDelete = deletePublitio,
  vimeoUsage = getVimeoUsage,
  vimeoUpload = uploadVimeo,
  vimeoDelete = deleteVimeo,
  enquiriesHandlers = createEnquiriesHandlers(),
  contentHandlers = createContentHandlers(),
  mediaPlacementsHandlers = createMediaPlacementsHandlers(),
  publitioLibraryHandlers = createPublitioLibraryHandlers({ db }),
  archiveBackupHandlers = createArchiveBackupHandlers({ db }),
} = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  // Request logger
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const durationMs = Date.now() - start;
      console.log(`[API] ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`);
    });
    next();
  });

  const upload = multer({
    dest: "uploads/",
    limits: { fileSize: 100 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
      if (allowedVideoTypes.has(file.mimetype)) {
        return callback(null, true);
      }
      const err = new Error("Unsupported video file type. Use MP4, WebM, or MOV.");
      err.statusCode = 400;
      return callback(err);
    },
  });
  const archiveUpload = multer({
    dest: os.tmpdir(),
    limits: { fileSize: MAX_ARCHIVE_UPLOAD_BYTES, files: 1 },
    fileFilter: (_req, file, callback) => {
      if (allowedVideoTypes.has(file.mimetype)) return callback(null, true);
      const err = new Error("Unsupported video file type. Use MP4, WebM, or MOV.");
      err.statusCode = 400;
      return callback(err);
    },
  });
  const receiveArchiveSource = (req, res, next) => {
    archiveUpload.single("file")(req, res, (error) => {
      if (!error) return next();
      Promise.resolve(archiveBackupHandlers.failTransfer(req, res, error)).catch(next);
      return undefined;
    });
  };

  // Health & configuration status (non-sensitive booleans only)
  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      service: "visualforge-api",
      firebaseAdminReady: Boolean(db),
      contactConfigured: Boolean(
        db ||
          (process.env.RESEND_API_KEY &&
            process.env.CONTACT_TO_EMAIL &&
            process.env.CONTACT_FROM_EMAIL)
      ),
    });
  });

  // Public CMS content, media placements & contact enquiry routes
  app.get("/api/content", contentHandlers.getContent);
  app.get("/api/media-placements", mediaPlacementsHandlers.getPlacements);
  app.post("/api/contact", contact);
  app.post(
    "/api/public/videos/:videoId/playback",
    archiveBackupHandlers.recordPlayback
  );

  // Admin CMS, media placements & enquiry management
  app.put("/api/admin/content", authMiddleware, contentHandlers.updateContent);
  app.put("/api/admin/media-placements", authMiddleware, mediaPlacementsHandlers.updatePlacements);
  app.get("/api/admin/enquiries", authMiddleware, enquiriesHandlers.listEnquiries);
  app.patch("/api/admin/enquiries/:id", authMiddleware, enquiriesHandlers.updateEnquiry);
  app.delete("/api/admin/enquiries/:id", authMiddleware, enquiriesHandlers.deleteEnquiry);

  // Admin-protected storage & media operations
  app.get("/api/getPublitioUsage", authMiddleware, publitioUsage);
  app.get(
    "/api/admin/publitio/library",
    authMiddleware,
    publitioLibraryHandlers.getLibrary
  );
  app.post(
    "/api/admin/publitio/import/:id",
    authMiddleware,
    publitioLibraryHandlers.importAsset
  );

  app.get("/api/getPublitioDetails/:id", authMiddleware, async (req, res) => {
    try {
      const cleanId = String(req.params.id || "").trim();
      if (!/^[A-Za-z0-9_-]{3,64}$/.test(cleanId)) {
        return res.status(400).json({ success: false, error: "Invalid Publitio asset ID." });
      }

      const API_KEY = process.env.PUBLITIO_API_KEY;
      const API_SECRET = process.env.PUBLITIO_API_SECRET;
      if (!API_KEY || !API_SECRET) {
        return res.status(503).json({ success: false, error: "Publitio integration is not configured." });
      }

      const api_timestamp = Math.floor(Date.now() / 1000).toString();
      const api_nonce = crypto.randomBytes(4).toString("hex");
      const signature_string = api_timestamp + api_nonce + API_SECRET;
      const api_signature = crypto
        .createHash("sha1")
        .update(signature_string)
        .digest("hex");

      const publitioUrl = `https://api.publit.io/v1/files/show/${encodeURIComponent(cleanId)}?api_key=${API_KEY}&api_timestamp=${api_timestamp}&api_nonce=${api_nonce}&api_signature=${api_signature}`;
      const publitioResponse = await fetch(publitioUrl);
      const data = await publitioResponse.json();

      if (!data.success) {
        return res.status(404).json({
          success: false,
          error: data.error?.message || "File not found",
        });
      }

      return res.json({ success: true, ...data });
    } catch (error) {
      console.error("Publitio details error:", error.message);
      return res.status(500).json({ success: false, error: "Failed to fetch Publitio metadata." });
    }
  });

  app.post("/api/uploadPublitio", authMiddleware, upload.single("file"), publitioUpload);
  app.delete("/api/deletePublitio/:id", authMiddleware, publitioDelete);

  app.get("/api/getVimeoUsage", authMiddleware, vimeoUsage);
  app.post("/api/uploadVimeo", authMiddleware, vimeoUpload);
  app.post("/api/deleteVimeo", authMiddleware, vimeoDelete);

  app.get("/api/admin/archive/status", authMiddleware, archiveBackupHandlers.status);
  app.get("/api/admin/archive/backups", authMiddleware, archiveBackupHandlers.list);
  app.post(
    "/api/admin/archive/backups/:videoId/start",
    authMiddleware,
    archiveBackupHandlers.beginUpload
  );
  app.post(
    "/api/admin/archive/backups/:videoId/source",
    authMiddleware,
    archiveBackupHandlers.transferHeartbeat,
    receiveArchiveSource,
    archiveBackupHandlers.receiveUpload
  );
  app.post(
    "/api/admin/archive/backups/:videoId/retry",
    authMiddleware,
    archiveBackupHandlers.retry
  );

  // Centralized error handler (including Multer file limit/type errors)
  app.use((err, _req, res, _next) => {
    void _next;
    if (err instanceof multer.MulterError) {
      const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File exceeds the 100 MB Publitio upload limit."
          : err.message;
      return res.status(status).json({ success: false, error: message });
    }

    const status = err.statusCode || 500;
    return res.status(status).json({
      success: false,
      error: err.message || "Unexpected server error.",
    });
  });

  return app;
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  const PORT = process.env.PORT || 3000;
  const archiveBackupHandlers = createArchiveBackupHandlers({ db });
  const app = createApp({ archiveBackupHandlers });
  const server = app.listen(PORT, () => {
    console.log(`VisualForge API running on port ${PORT}`);
    archiveBackupHandlers.startWorker();
  });
  server.requestTimeout = ARCHIVE_REQUEST_TIMEOUT_MS;
}

export default createApp;
