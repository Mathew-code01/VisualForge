import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import Seo from "../components/Seo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { formatDuration, sortProjects } from "../utils/media.js";
import { staggerContainer, staggerItem } from "../utils/motion.js";
import "../styles/pages/editorialPages.css";

export default function Insights() {
  const [films, setFilms] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    getVideos()
      .then((items) => {
        if (!active) return;
        const selected = sortProjects(selectPublicVideos(items, "insights"), "newest");
        setFilms(selected);
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Insights project load failed:", error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="editorial-page insights-page">
      <Seo
        title="Insights — Big Day"
        description="Films and studio notes from Big Day’s editing and post-production practice."
      />

      <header className="editorial-hero editorial-hero--dark" data-theme="dark">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="editorial-hero__top"
        >
          <motion.p className="editorial-eyebrow" variants={staggerItem}>
            <span aria-hidden="true" /> Notes on the moving image
          </motion.p>
          <motion.h1 variants={staggerItem}>
            Ideas take shape
            <br />
            in the <em>edit.</em>
          </motion.h1>
        </motion.div>

        <div className="editorial-hero__bottom">
          <p>
            A curated view of published films selected for Insights, alongside
            notes on how Big Day approaches post-production.
          </p>
          <span className="editorial-index mono">INSIGHTS / FILMS</span>
        </div>
      </header>

      <section className="insights-collection" data-theme="light">
        <div className="insights-collection__heading">
          <div>
            <p className="editorial-eyebrow editorial-eyebrow--light">
              Selected from the archive
            </p>
            <h2>
              Films in <em>focus.</em>
            </h2>
          </div>
          <Link to="/work" className="vf-link">
            All work <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {status === "loading" && (
          <div className="insights-collection__grid" aria-label="Loading films">
            {[1, 2].map((slot) => (
              <div className="insight-film" key={slot}>
                <div className="insight-film__media vf-skeleton" />
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <p className="editorial-state" role="alert">
            Published films could not be loaded. Please try again later.
          </p>
        )}

        {status === "ready" && films.length === 0 && (
          <div className="editorial-empty">
            <span className="mono">01 / —</span>
            <h3>No films selected for Insights yet.</h3>
            <p>
              Visit the Work archive to browse all projects currently published
              by Big Day.
            </p>
            <Link to="/work" className="vf-link">
              Explore work <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}

        {films.length > 0 && (
          <div className="insights-collection__grid">
            {films.map((film, index) => {
              const duration = formatDuration(film.duration);
              return (
                <article className="insight-film" key={film.id}>
                  <Link
                    to={`/work/${film.id}`}
                    className="insight-film__media"
                    aria-label={`View ${film.title || "film"}`}
                  >
                    {film.thumbnail ? (
                      <img
                        src={film.thumbnail}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="insight-film__no-poster" aria-hidden="true" />
                    )}
                    <span className="insight-film__number mono">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="insight-film__play" aria-hidden="true">
                      <Play size={15} fill="currentColor" />
                    </span>
                    <ArrowUpRight
                      className="insight-film__arrow"
                      size={18}
                      aria-hidden="true"
                    />
                  </Link>
                  <div className="insight-film__caption">
                    <div className="insight-film__meta">
                      <h3>{film.title || "Untitled film"}</h3>
                      {duration && <span className="mono">{duration}</span>}
                    </div>
                    {film.category && <p>{film.category}</p>}
                    {film.description && (
                      <p className="insight-film__description">
                        {film.description}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="insights-note" data-theme="dark">
        <p className="editorial-eyebrow">
          <span aria-hidden="true" /> Studio notes
        </p>
        <div>
          <h2>
            The edit is where intention becomes <em>visible.</em>
          </h2>
          <p>
            Written articles are not currently published in a separate CMS
            collection. Films shown above are drawn directly from the existing
            public Firestore video archive where Insights visibility is enabled.
          </p>
        </div>
      </section>
    </div>
  );
}
