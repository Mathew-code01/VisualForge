/**
 * Public-facing visibility policy for the existing Firestore `videos` collection.
 *
 * Rules:
 * 1. Only `status === "active"` (or missing legacy status) documents are public.
 * 2. If `pageVisibility` explicitly enables at least one page (`true`), enforce
 *    that per-page flag strictly.
 * 3. Legacy/default records where `pageVisibility` is missing OR every flag is
 *    still `false` (the original AdminUpload default) remain publicly eligible
 *    on `home` and `work` so existing uploaded videos are never silently hidden.
 */
export function selectPublicVideos(videos, page) {
  if (!Array.isArray(videos)) return [];

  return videos.filter((video) => {
    const status = String(video?.status || "active").toLowerCase();
    if (status !== "active") return false;

    const visibility = video?.pageVisibility;
    if (!visibility || typeof visibility !== "object") return true;

    const hasAnyExplicitTrue = Object.values(visibility).some((val) => val === true);
    if (!hasAnyExplicitTrue) {
      return page === "work" || page === "home" || !page;
    }

    return Object.hasOwn(visibility, page) ? visibility[page] === true : true;
  });
}
