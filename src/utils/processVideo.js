// src/utils/processVideo.js
// Browser-side inspection of a local video file before upload.

import { ratioToOrientation } from "./orientation.js";

function loadVideo(file) {
  const video = document.createElement("video");
  const objectUrl = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = objectUrl;
  const dispose = () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  };
  return { video, dispose };
}

/** Duration plus true pixel dimensions, so orientation is measured, not guessed. */
export async function extractMetadata(file) {
  return new Promise((resolve) => {
    const { video, dispose } = loadVideo(file);
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      dispose();
      resolve(value);
    };
    const timer = setTimeout(
      () => finish({ duration: 0, resolution: "", width: 0, height: 0, aspectRatio: 0, orientation: "landscape" }),
      15000
    );

    video.onloadedmetadata = () => {
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;
      const aspectRatio = width && height ? Number((width / height).toFixed(4)) : 0;
      finish({
        duration: Number.isFinite(video.duration) ? +video.duration.toFixed(2) : 0,
        resolution: width && height ? `${width}x${height}` : "",
        width,
        height,
        aspectRatio,
        orientation: width && height ? ratioToOrientation(width / height) : "landscape",
      });
    };
    video.onerror = () =>
      finish({ duration: 0, resolution: "", width: 0, height: 0, aspectRatio: 0, orientation: "landscape" });
  });
}

/**
 * Poster frame as a JPEG data URL.
 *  - keeps the video's real aspect ratio (a portrait film is NOT squashed to 16:9)
 *  - defaults to a frame ~12% in (capped at 4s) rather than frame 0, which is
 *    usually a black fade-in
 *  - `maxEdge` bounds the longest side to keep the Firestore document small
 */
export async function generateThumbnail(file, { time, maxEdge = 960, quality = 0.82 } = {}) {
  return new Promise((resolve) => {
    const { video, dispose } = loadVideo(file);
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      dispose();
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 20000);

    const draw = () => {
      try {
        const sw = video.videoWidth;
        const sh = video.videoHeight;
        if (!sw || !sh) return finish(null);
        const scale = Math.min(1, maxEdge / Math.max(sw, sh));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(sw * scale);
        canvas.height = Math.round(sh * scale);
        canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL("image/jpeg", quality));
      } catch (error) {
        console.warn("Thumbnail generation failed:", error?.message);
        finish(null);
      }
    };

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const requested = Number.isFinite(time) ? time : Math.min(duration * 0.12, 4);
      const target = Math.max(0, Math.min(requested, Math.max(0, duration - 0.1)));
      video.onseeked = draw;
      video.currentTime = target;
    };
    video.onerror = () => finish(null);
  });
}
