import { auth, db } from "./config.js";
import { apiUrl } from "../config/api.js";

import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { DEFAULT_VIDEO_CONTROL } from "./videoSchema.js";

async function adminHeaders(extra = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("An authenticated admin session is required.");
  const token = await user.getIdToken();
  return { ...extra, Authorization: `Bearer ${token}` };
}

export async function updateVideoDescription(docId, newDescription) {
  const videoRef = doc(db, "videos", docId);
  await updateDoc(videoRef, { description: newDescription });
  return { success: true };
}

export async function saveMetadataOnly(videoMetadata) {
  const docRef = await addDoc(collection(db, "videos"), {
    title: videoMetadata.title,
    category: videoMetadata.category,
    client: videoMetadata.client || "",
    year: videoMetadata.year || "",
    uploaderId: videoMetadata.uploaderId || "ADMIN",
    createdAt: serverTimestamp(),

    size: videoMetadata.size || 0,
    duration: videoMetadata.duration || 0,
    resolution: videoMetadata.resolution || "",
    thumbnail: videoMetadata.thumbnail || null,

    platform: videoMetadata.platform,
    url: videoMetadata.uploadedUrl || videoMetadata.url,
    resourceId: videoMetadata.resourceId,

    description: videoMetadata.description || "",
    tags: Array.isArray(videoMetadata.tags) ? videoMetadata.tags : [],

    placement: videoMetadata.placement || DEFAULT_VIDEO_CONTROL.placement,
    section: videoMetadata.section || DEFAULT_VIDEO_CONTROL.section,
    status: videoMetadata.status || DEFAULT_VIDEO_CONTROL.status,
    featured: videoMetadata.featured ?? DEFAULT_VIDEO_CONTROL.featured,
    order: videoMetadata.order ?? DEFAULT_VIDEO_CONTROL.order,
    displaySettings:
      videoMetadata.displaySettings || DEFAULT_VIDEO_CONTROL.displaySettings,
    pageVisibility: {
      ...DEFAULT_VIDEO_CONTROL.pageVisibility,
      ...(videoMetadata.pageVisibility || {}),
    },
  });

  return {
    id: docRef.id,
    metadataSaved: true,
    url: videoMetadata.uploadedUrl || videoMetadata.url,
    resourceId: videoMetadata.resourceId,
  };
}

export async function recoverGhostAsset(publitioId, title, category, description) {
  const response = await fetch(
    apiUrl(`/api/getPublitioDetails/${encodeURIComponent(publitioId.trim())}`),
    { headers: await adminHeaders() }
  );
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Asset not found in cloud storage.");
  }

  const docRef = await addDoc(collection(db, "videos"), {
    title: title || data.title,
    category: category || "Commercial",
    description: description || "",
    createdAt: serverTimestamp(),
    platform: "publitio",
    url: data.url_preview,
    thumbnail: data.url_thumbnail,
    resourceId: publitioId.trim(),
    size: parseFloat((data.size / (1024 * 1024)).toFixed(2)),
    duration: data.duration || 0,
    resolution: data.width && data.height ? `${data.width}x${data.height}` : "",
    tags: ["recovered-manual"],
    ...DEFAULT_VIDEO_CONTROL,
  });

  return { success: true, id: docRef.id };
}

export async function uploadVideo(
  file,
  title,
  category,
  uploaderId,
  onProgress = () => {},
  metadata = {}
) {
  const sizeMB = file.size / (1024 * 1024);

  const uploadResult =
    sizeMB < 100
      ? await uploadToPublitio(file, onProgress)
      : await uploadToVimeo(file, title, onProgress);

  const thumbnail = metadata.thumbnail || (await generateThumbnail(file));

  onProgress(100);
  onProgress(101);

  try {
    const docRef = await addDoc(collection(db, "videos"), {
      title,
      category,
      client: metadata.client || "",
      year: metadata.year || "",
      uploaderId,
      createdAt: serverTimestamp(),
      size: +sizeMB.toFixed(2),
      duration: metadata.duration || 0,
      resolution: metadata.resolution || "",
      thumbnail,
      platform: uploadResult.platform,
      url: uploadResult.url,
      resourceId: uploadResult.resourceId,
      description: metadata.description || "",
      tags: Array.isArray(metadata.tags) ? metadata.tags : [],
      placement: metadata.placement || DEFAULT_VIDEO_CONTROL.placement,
      section: metadata.section || DEFAULT_VIDEO_CONTROL.section,
      status: metadata.status || DEFAULT_VIDEO_CONTROL.status,
      featured: metadata.featured ?? DEFAULT_VIDEO_CONTROL.featured,
      order: metadata.order ?? DEFAULT_VIDEO_CONTROL.order,
      displaySettings:
        metadata.displaySettings || DEFAULT_VIDEO_CONTROL.displaySettings,
      pageVisibility: {
        ...DEFAULT_VIDEO_CONTROL.pageVisibility,
        ...(metadata.pageVisibility || {}),
      },
    });

    return {
      id: docRef.id,
      ...uploadResult,
      thumbnail,
      metadataSaved: true,
    };
  } catch (firestoreErr) {
    console.error("METADATA SAVE FAILED:", firestoreErr.message);
    return {
      ...uploadResult,
      thumbnail,
      title,
      category,
      client: metadata.client || "",
      year: metadata.year || "",
      size: +sizeMB.toFixed(2),
      duration: metadata.duration || 0,
      resolution: metadata.resolution || "",
      description: metadata.description || "",
      uploadedUrl: uploadResult.url,
      error: "Database connection lost. Please click Retry.",
      metadataSaved: false,
      fileUploaded: true,
    };
  }
}

async function uploadToPublitio(file, onProgress) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("An authenticated admin session is required.");

  const formData = new FormData();
  formData.append("file", file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiUrl("/api/uploadPublitio"));
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress(Number(((e.loaded / e.total) * 100).toFixed(2)));
      }
    };

    xhr.onload = () => {
      let res = {};
      try {
        res = JSON.parse(xhr.responseText);
      } catch {
        res = {};
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        return reject(new Error(res?.error || `Upload failed (${xhr.status})`));
      }
      if (!res.success) {
        return reject(new Error(res.error || "Publitio upload failed"));
      }
      return resolve({ ...res, resourceId: res.id });
    };

    xhr.onerror = () => reject(new Error("Backend upload network error"));
    xhr.send(formData);
  });
}

async function uploadToVimeo(file, title, onProgress) {
  const headers = await adminHeaders({ "Content-Type": "application/json" });
  const response = await fetch(apiUrl("/api/uploadVimeo"), {
    method: "POST",
    headers,
    body: JSON.stringify({ title, size: file.size }),
  });

  const session = await response.json();
  if (!response.ok || !session.uploadUrl) {
    throw new Error(session.error || "Vimeo failed to create upload session");
  }

  await uploadTusChunk(session.uploadUrl, file, onProgress);

  return {
    platform: "vimeo",
    url: `https://vimeo.com/${session.vimeoId}`,
    resourceId: session.vimeoId,
  };
}

export async function updateVideoMetadata(docId, updates) {
  const videoRef = doc(db, "videos", docId);

  await updateDoc(videoRef, {
    title: updates.title || "",
    description: updates.description || "",
    category: updates.category || "",
    client: updates.client || "",
    year: updates.year || "",
    section: updates.section || "",
    placement: Array.isArray(updates.placement) ? updates.placement : [],
    tags: Array.isArray(updates.tags) ? updates.tags : [],
    pageVisibility: {
      ...DEFAULT_VIDEO_CONTROL.pageVisibility,
      ...(updates.pageVisibility || {}),
    },
    displaySettings: {
      ...DEFAULT_VIDEO_CONTROL.displaySettings,
      ...(updates.displaySettings || {}),
    },
    featured: Boolean(updates.featured),
    order: Number(updates.order || 0),
    status: updates.status || "active",
  });

  return { success: true };
}

function uploadTusChunk(uploadUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PATCH", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", "application/offset+octet-stream");
    xhr.setRequestHeader("Tus-Resumable", "1.0.0");
    xhr.setRequestHeader("Upload-Offset", "0");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress(Number(((e.loaded / e.total) * 100).toFixed(2)));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 204) resolve(true);
      else reject(new Error(`TUS upload failed: ${xhr.status}`));
    };

    xhr.onerror = () => reject(new Error("TUS network error"));
    xhr.send(file);
  });
}

function generateThumbnail(file) {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;
    video.currentTime = 0.1;

    video.onloadeddata = () => {
      canvas.width = 320;
      canvas.height = 180;
      ctx?.drawImage(video, 0, 0, 320, 180);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
      URL.revokeObjectURL(objectUrl);
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
  });
}

export async function getVideos() {
  const q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export async function deleteVideo(docId, platform, resourceId) {
  if (platform === "publitio" && resourceId) await deletePublitio(resourceId);
  if (platform === "vimeo" && resourceId) await deleteVimeo(resourceId);
  await deleteDoc(doc(db, "videos", docId));
  return true;
}

async function deletePublitio(resourceId) {
  const res = await fetch(
    apiUrl(`/api/deletePublitio/${encodeURIComponent(resourceId)}`),
    {
      method: "DELETE",
      headers: await adminHeaders(),
    }
  );
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Publitio delete failed");
  }
}

async function deleteVimeo(resourceId) {
  const res = await fetch(apiUrl("/api/deleteVimeo"), {
    method: "POST",
    headers: await adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ resourceId }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Vimeo delete failed");
  }
}

export async function linkExistingPublitioVideo(publitioId) {
  const cleanId = publitioId.trim();
  const response = await fetch(
    apiUrl(`/api/getPublitioDetails/${encodeURIComponent(cleanId)}`),
    { headers: await adminHeaders() }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    const errorHint = data.error?.message?.includes("doesn't exist")
      ? "Video not found. Use the short 8-character ID."
      : data.error || "Unable to fetch asset details.";
    throw new Error(errorHint);
  }

  const sizeInMB = (data.size / (1024 * 1024)).toFixed(2);
  const docRef = await addDoc(collection(db, "videos"), {
    title: data.title || "Recovered Asset",
    category: "Commercial",
    uploaderId: "ADMIN_RECOVERY",
    createdAt: serverTimestamp(),
    platform: "publitio",
    url: data.url_preview,
    thumbnail: data.url_thumbnail,
    resourceId: cleanId,
    size: parseFloat(sizeInMB),
    duration: data.duration || 0,
    resolution: data.width && data.height ? `${data.width}x${data.height}` : "",
    tags: ["recovered"],
    ...DEFAULT_VIDEO_CONTROL,
  });

  return { success: true, id: docRef.id };
}

export default uploadVideo;
