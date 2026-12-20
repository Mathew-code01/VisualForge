// src/components/WorkPreview.jsx
// src/components/WorkPreview.jsx

import { Link } from "react-router-dom";
import works from "../data/works";
import WorkCard from "./WorkCard";
import "../styles/components/workpreview.css";

const WorkPreview = () => {
  const preview = works.slice(0, 3);

  return (
    <section className="portfolio-preview container fade-section">
      <h2 className="pp-title fade-up">Project Highlights</h2>

      <p className="pp-subtitle fade-up delay-1">
        A glimpse into some of our standout creative projects.
      </p>

      <div className="pp-grid">
        {preview.map((work, i) => (
          <div key={work.id} className={`fade-up delay-${i + 2}`}>
            <WorkCard work={work} />
          </div>
        ))}
      </div>

      <div className="pp-cta fade-up delay-5">
        <Link to="/work" className="pp-btn">
          Explore Full Project →
        </Link>
      </div>
    </section>
  );
};

export default WorkPreview;

