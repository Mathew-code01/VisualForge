import { Link } from "react-router-dom";
import { getAspectCss, getOrientation } from "../../utils/orientation";

/** Three real posters fanned out as the closing visual. Renders nothing without posters. */
export default function ClosingFan({ projects = [] }) {
  // Widescreen films first: they read best fanned out. Vertical films fill any remaining places.
  const withPoster = projects.filter((p) => p?.thumbnail);
  const items = [
    ...withPoster.filter((p) => getOrientation(p) === "landscape"),
    ...withPoster.filter((p) => getOrientation(p) !== "landscape"),
  ].slice(0, 3);
  if (items.length === 0) return null;
  return (
    <div className="fan" aria-label="Recent films">
      {items.map((project, i) => (
        <Link key={project.id} to={`/work/${project.id}`} aria-label={`Watch ${project.title || "film"}`} className={`fan__card fan__card--${i}`} data-orientation={getOrientation(project)} style={{ aspectRatio: getAspectCss(project) }}>
          <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
          <span className="fan__cap">{project.title || "Untitled film"}</span>
        </Link>
      ))}
    </div>
  );
}
