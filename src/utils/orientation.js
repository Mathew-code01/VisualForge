/**
 * Orientation / aspect-ratio model shared by every component that shows a film.
 *
 * Priority for a project's shape:
 *   1. explicit `orientation` set by an admin ("landscape" | "portrait" | "square")
 *   2. `aspectRatio` (number, width / height)
 *   3. `width` + `height`
 *   4. `resolution` string such as "1080x1920" (what the upload form records today)
 *   5. landscape 16:9 (every film uploaded before this field existed)
 */

export const ORIENTATIONS = ["landscape", "portrait", "square"];
const DEFAULT_RATIO = 16 / 9;

export function parseResolution(value) {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(\d{2,5})\s*[x×X]\s*(\d{2,5})$/);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  return width > 0 && height > 0 ? { width, height } : null;
}

export function ratioToOrientation(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return "landscape";
  if (ratio < 0.95) return "portrait";
  if (ratio > 1.05) return "landscape";
  return "square";
}

/** width / height */
export function getAspectRatio(project) {
  const explicit = project?.orientation;
  const measured = (() => {
    const ratio = Number(project?.aspectRatio);
    if (ratio > 0 && Number.isFinite(ratio)) return ratio;
    const w = Number(project?.width);
    const h = Number(project?.height);
    if (w > 0 && h > 0) return w / h;
    const parsed = parseResolution(project?.resolution);
    return parsed ? parsed.width / parsed.height : null;
  })();

  if (ORIENTATIONS.includes(explicit)) {
    // An admin override decides the *shape*; keep the measured ratio only if it agrees.
    if (measured && ratioToOrientation(measured) === explicit) return measured;
    return explicit === "portrait" ? 9 / 16 : explicit === "square" ? 1 : DEFAULT_RATIO;
  }
  return measured || DEFAULT_RATIO;
}

export function getOrientation(project) {
  if (ORIENTATIONS.includes(project?.orientation)) return project.orientation;
  return ratioToOrientation(getAspectRatio(project));
}

/** Value for the CSS `aspect-ratio` property, snapped to common formats. */
export function getAspectCss(project) {
  const ratio = getAspectRatio(project);
  const near = (target) => Math.abs(ratio - target) / target < 0.02;
  if (near(16 / 9)) return "16 / 9";
  if (near(9 / 16)) return "9 / 16";
  if (near(1)) return "1 / 1";
  if (near(4 / 5)) return "4 / 5";
  if (near(4 / 3)) return "4 / 3";
  return `${ratio.toFixed(4)} / 1`;
}

export function describeFormat(project) {
  const orientation = getOrientation(project);
  return orientation === "portrait" ? "Vertical" : orientation === "square" ? "Square" : "Widescreen";
}
