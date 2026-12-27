// src\components\home\ProblemSection.jsx

// src/components/home/ProblemSection.jsx

import React from "react";
import "../../styles/components/problemSection.css";

const ProblemSection = () => {
  return (
    <section
      className="problem-section section-dark grain"
      id="problem"
      aria-labelledby="problem-section-title"
    >
      <div className="problem-section__glow" aria-hidden="true" />

      <div className="problem-section__inner section-container">
        {/* =========================================================
            TOP META
        ========================================================= */}
        <div className="problem-section__top">
          <span className="problem-section__number mono">03</span>

          <span className="problem-section__label eyebrow">
            The Edit
          </span>
        </div>

        <div className="problem-section__divider divider-soft" />

        {/* =========================================================
            MAIN CONTENT
        ========================================================= */}
        <div className="problem-section__content">
          {/* LEFT — INTRO */}
          <div className="problem-section__intro">
            <p className="problem-section__kicker">
              A story lives in the cut.
            </p>

            <h2
              id="problem-section-title"
              className="problem-section__title"
            >
              Good footage needs{" "}
              <span className="problem-section__title-muted">
                a considered edit.
              </span>
            </h2>
          </div>

          {/* RIGHT — MESSAGE */}
          <div className="problem-section__message">
            <p className="problem-section__statement">
              Meaning is shaped by what stays, what moves and when it lands.
            </p>

            <p className="problem-section__supporting">
              Every choice serves the feeling and the format.
            </p>
          </div>
        </div>

        {/* =========================================================
            CLARITY TRANSITION
        ========================================================= */}
        <div className="problem-section__clarity">
          <div className="problem-section__clarity-head">
            <span className="problem-section__clarity-label mono">
              The shift
            </span>

            <span className="problem-section__clarity-line" />
          </div>

          <div className="problem-section__sequence">
            <div className="problem-section__step">
              <span className="problem-section__step-index">01</span>

              <span className="problem-section__step-text">
                Footage
              </span>
            </div>

            <span
              className="problem-section__arrow"
              aria-hidden="true"
            >
              →
            </span>

            <div className="problem-section__step">
              <span className="problem-section__step-index">02</span>

              <span className="problem-section__step-text">
                The edit
              </span>
            </div>

            <span
              className="problem-section__arrow"
              aria-hidden="true"
            >
              →
            </span>

            <div className="problem-section__step problem-section__step--active">
              <span className="problem-section__step-index">03</span>

              <span className="problem-section__step-text">
                Finished film
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================
            BOTTOM STATEMENT
        ========================================================= */}
        <div className="problem-section__bottom">
          <span className="problem-section__bottom-line" />

          <p className="problem-section__bottom-copy">
            From first assembly to final export, bring image and sound together around the intent.
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProblemSection;
