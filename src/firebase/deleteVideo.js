import { auth, db } from "./config.js";
import { doc, deleteDoc } from "firebase/firestore";
import { apiUrl } from "../config/api.js";

export async function deleteVideo(id, platform, resourceId) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("An authenticated admin session is required.");
  }

  const token = await user.getIdToken();
  const headers = { Authorization: `Bearer ${token}` };

  if (platform === "publitio" && resourceId) {
    const response = await fetch(
      apiUrl(`/api/deletePublitio/${encodeURIComponent(resourceId)}`),
      { method: "DELETE", headers }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      throw new Error(data.error || "Publitio cloud deletion failed.");
    }
  } else if (platform === "vimeo" && resourceId) {
    const response = await fetch(apiUrl("/api/deleteVimeo"), {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ resourceId }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      throw new Error(data.error || "Vimeo cloud deletion failed.");
    }
  }

  await deleteDoc(doc(db, "videos", id));
  return { success: true };
}
