// server/functions/uploadPublitio.js

import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import crypto from "crypto";

// Use the standard file-create endpoint. The previous hard-coded preset ID
// applied account-specific preset settings and caused Publitio to reject
// ordinary MP4 uploads with a Business-plan 3D-model restriction.
const PUBLITIO_ENDPOINT = "https://api.publit.io/v1/files/create";

export default async function handler(req, res) {
  console.log("\n--- 🛰️ [UPLOAD] PUBLITIO PROCESS START ---");

  const API_KEY = process.env.PUBLITIO_API_KEY;
  const API_SECRET = process.env.PUBLITIO_API_SECRET;

  if (!API_KEY || !API_SECRET) {
    console.error("❌ [UPLOAD] ERROR: Publitio credentials missing");
    return res.status(500).json({ error: "Publitio credentials missing" });
  }

  if (!req.file) {
    console.error("❌ [UPLOAD] ERROR: No file attached to request");
    return res.status(400).json({ error: "No file uploaded" });
  }

  const tempFilePath = req.file.path;

  console.log(
    `📁 [UPLOAD] Processing: ${req.file.originalname} (${(
      req.file.size /
      1024 /
      1024
    ).toFixed(2)} MB)`
  );

  try {
    const api_timestamp = Math.floor(Date.now() / 1000).toString();
    const api_nonce = crypto.randomBytes(4).toString("hex");
    const api_signature = crypto
      .createHash("sha1")
      .update(api_timestamp + api_nonce + API_SECRET)
      .digest("hex");

    const form = new FormData();
    form.append("api_key", API_KEY);
    form.append("api_timestamp", api_timestamp);
    form.append("api_nonce", api_nonce);
    form.append("api_signature", api_signature);
    form.append("file", fs.createReadStream(tempFilePath));
    form.append("title", req.file.originalname);
    form.append("privacy", "1");
    form.append("option_download", "1");
    form.append("option_hls", "0");
    form.append("option_ad", "0");
    form.append("option_transform", "0");

    console.log("📤 [UPLOAD] Sending stream to standard Publitio file-create endpoint...");

    const response = await axios.post(PUBLITIO_ENDPOINT, form, {
      headers: {
        ...form.getHeaders(),
        Accept: "application/json",
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 300000,
    });

    if (!response.data?.success) {
      const message =
        response.data?.error?.message || "Publitio upload failed";
      console.error("❌ [UPLOAD] Publitio rejected the file:", message);
      return res.status(502).json({
        success: false,
        error: message,
        provider: "publitio",
      });
    }

    // 6. Success Log & Normalized Media Metadata
    const width = Number(response.data.width) || 0;
    const height = Number(response.data.height) || 0;
    const durationValue = response.data.duration;
    const duration =
      durationValue !== null &&
      durationValue !== undefined &&
      durationValue !== "" &&
      Number.isFinite(Number(durationValue))
        ? Number(Number(durationValue).toFixed(2))
        : 0;
    const aspectRatio = width > 0 && height > 0 ? Number((width / height).toFixed(4)) : 0;
    const orientation =
      width > 0 && height > 0
        ? aspectRatio < 0.95
          ? "portrait"
          : aspectRatio > 1.05
            ? "landscape"
            : "square"
        : "";
    const resolution = width > 0 && height > 0 ? `${width}x${height}` : "";
    console.log(`✅ [UPLOAD] SUCCESS! ID: ${response.data.id}`);
    console.log("--- 🏁 [UPLOAD] COMPLETE ---\n");

    return res.json({
      success: true,
      platform: "publitio",
      id: response.data.id,
      resourceId: response.data.id,
      url: response.data.url_preview,
      thumbnail: response.data.url_thumbnail,
      download: response.data.url_download,
      width,
      height,
      duration,
      resolution,
      aspectRatio,
      orientation,
    });
  } catch (err) {
    const providerMessage =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.message;

    console.error("🔥 [UPLOAD] CRITICAL ERROR:", {
      status: err.response?.status || null,
      message: providerMessage,
    });

    return res.status(err.response?.status === 413 ? 413 : 502).json({
      success: false,
      error: providerMessage,
      provider: "publitio",
    });
  } finally {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
        console.log("🧹 [UPLOAD] Local temp file cleared.");
      } catch (cleanupError) {
        console.error("⚠️ [UPLOAD] Temp-file cleanup failed:", cleanupError.message);
      }
    }
  }
}