import fetch from "node-fetch";

const MAX_VIMEO_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB ceiling

export default async function handler(req, res) {
  try {
    const VIMEO_TOKEN = process.env.VIMEO_ACCESS_TOKEN;

    if (!VIMEO_TOKEN) {
      return res.status(503).json({ success: false, error: "Vimeo integration is not configured." });
    }

    const { title, size } = req.body || {};
    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const numericSize = Number(size);

    if (!cleanTitle || cleanTitle.length > 200) {
      return res.status(400).json({ success: false, error: "A valid video title is required." });
    }

    if (!Number.isFinite(numericSize) || numericSize <= 0 || numericSize > MAX_VIMEO_BYTES) {
      return res.status(400).json({ success: false, error: "A valid video file size is required." });
    }

    const createRes = await fetch("https://api.vimeo.com/me/videos", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${VIMEO_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        upload: {
          approach: "tus",
          size: numericSize,
        },
        name: cleanTitle,
      }),
    });

    const json = await createRes.json();

    if (!json.upload || !json.upload.upload_link) {
      return res.status(400).json({
        success: false,
        error: json.error || "Could not create Vimeo TUS upload session",
      });
    }

    const uploadUrl = json.upload.upload_link;
    const vimeoId = json.uri.split("/").pop();

    return res.json({
      success: true,
      uploadUrl,
      vimeoId,
    });
  } catch (err) {
    console.error("Vimeo backend error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
