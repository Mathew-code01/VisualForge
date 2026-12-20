import { Link } from "react-router-dom";

/** Three real posters fanned out as the closing visual. Renders nothing without posters. */
export default function ClosingFan({ projects = [] }) {
  const items = projects.filter((p) => p?.thumbnail).slice(0, 3);
  if (items.length === 0) return null;
  return (
    <div className="fan" aria-label="Recent films">
      {items.map((project, i) => (
        <Link key={project.id} to={`/work/${project.id}`} className={`fan__card fan__card--${i}`}>
          <img src={project.thumbnail} alt="" loading="lazy" decoding="async" />
          <span className="fan__cap">{project.title || "Untitled film"}</span>
        </Link>
      ))}
    </div>
  );
}
