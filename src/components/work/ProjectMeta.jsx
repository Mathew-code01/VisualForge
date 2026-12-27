// src\components\work\ProjectMeta.jsx
// src/components/work/ProjectMeta.jsx

import { memo } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiPlay,
} from "react-icons/fi";

import SafeThumbnail from "../SafeThumbnail.jsx";
import "../../styles/components/projectMeta.css";

/* ================================================================
   PROJECT META
   ----------------------------------------------------------------
   Premium editorial archive row.

   Used by:
   - ProjectArchive.jsx

   Design goals:
   • Large editorial typography
   • Premium hover interaction
   • Smooth transitions
   • Fully responsive
================================================================ */

const ProjectMeta = memo(({ work, index }) => {
  const projectNumber = String(index + 1).padStart(2, "0");

  const {
    id,
    title = `Project ${projectNumber}`,
    category = "Creative Direction",
    description = "Selected project from the archive.",
    thumbnail = "",
    year = new Date().getFullYear(),
    client = "Confidential",
  } = work;

  return (
    <Link
      to={`/work/${id}`}
      className="project-meta"
      aria-label={`Open ${title}`}
    >
      {/* ==========================================
          Background Effects
      ========================================== */}

      <span className="project-meta-border" />

      <span className="project-meta-glow" />

      {/* ==========================================
          Number
      ========================================== */}

      <div className="project-meta-number">
        <span>{projectNumber}</span>
      </div>

      {/* ==========================================
          Main Content
      ========================================== */}

      <div className="project-meta-content">
        <div className="project-meta-top">
          <span className="project-meta-category">
            {category}
          </span>

          <span className="project-meta-client">
            {client}
          </span>
        </div>

        <h3 className="project-meta-title">
          {title}
        </h3>

        <p className="project-meta-description">
          {description}
        </p>
      </div>

      {/* ==========================================
          Thumbnail Preview
      ========================================== */}

      <div className="project-meta-preview">
        {thumbnail ? (
          <SafeThumbnail
            src={thumbnail}
            backup={work.archiveBackup}
            alt={`${title} preview`}
          />
        ) : (
          <div className="project-meta-placeholder">
            <FiPlay />

            <span>Preview</span>
          </div>
        )}
      </div>

      {/* ==========================================
          Meta
      ========================================== */}

      <div className="project-meta-side">
        <span className="project-meta-year">
          {year}
        </span>

        <div className="project-meta-action">
          <span>
            View Project
          </span>

          <span className="project-meta-icon">
            <FiArrowUpRight />
          </span>
        </div>
      </div>

      {/* ==========================================
          Mobile Footer
      ========================================== */}

      <div className="project-meta-mobile">
        <span>{category}</span>

        <span>{year}</span>

        <FiArrowUpRight />
      </div>
    </Link>
  );
});

ProjectMeta.displayName = "ProjectMeta";

export default ProjectMeta;