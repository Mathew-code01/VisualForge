import fetch from "node-fetch";

export default async function handler(req, res) {
  try {
    const TOKEN = process.env.VIMEO_ACCESS_TOKEN;
    if (!TOKEN) {
      return res.status(503).json({ success: false, error: "Vimeo integration is not configured." });
    }

    const { resourceId } = req.body || {};
    const cleanId = typeof resourceId === "string" ? resourceId.trim() : "";
    if (!/^\d+$/.test(cleanId)) {
      return res.status(400).json({ success: false, error: "A valid numeric Vimeo resourceId is required." });
    }

    const response = await fetch(`https://api.vimeo.com/videos/${cleanId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        Accept: "application/vnd.vimeo.*+json;version=3.4",
      },
    });

    if (response.status === 404) {
      return res.json({ success: true, message: "Already deleted" });
    }

    if (!response.ok) {
      const error = await response.json();
      return res.status(response.status).json({
        success: false,
        error: error.error || "Vimeo delete failed",
      });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("VIMEO DELETE ERROR:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
