/** Public-facing visibility policy for the existing videos collection. */
export function selectPublicVideos(videos, page) {
  if (!Array.isArray(videos)) return [];

  return videos.filter((video) => {
    const status = String(video?.status || "active").toLowerCase();
    const visibility = video?.pageVisibility;
    const pageEnabled = visibility && Object.hasOwn(visibility, page)
      ? visibility[page] === true
      : true;

    return status === "active" && pageEnabled;
  });
}
