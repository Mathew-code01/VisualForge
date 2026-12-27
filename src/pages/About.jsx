import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import PageHero from "../components/PageHero";
import Seo from "../components/Seo";
import SmartVideo from "../components/SmartVideo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import { sortProjects } from "../utils/media.js";
import useSiteContent from "../hooks/useSiteContent.js";
import useMediaPlacements, { resolvePlacedVideo } from "../hooks/useMediaPlacements.js";
import { getAspectCss, getOrientation } from "../utils/orientation.js";
import "../styles/pages/editorialPages.css";

export default function About() {
  const content = useSiteContent();
  const placements = useMediaPlacements();
  const [videos, setVideos] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    getVideos()
      .then((items) => {
        if (!active) return;
        const eligible = selectPublicVideos(items, "work");
        setVideos(sortProjects(eligible, "featured"));
        setStatus("ready");
      })
      .catch((error) => {
        console.error("About project load failed:", error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const film = resolvePlacedVideo(videos, placements, "aboutFeature", "about");
  // The hero shows a different published film from the feature section below,
  // so one page never shows the same film twice (unless it is the only one).
  const heroFilm =
    videos.find((item) => item.id !== film?.id && getOrientation(item) === "landscape") ||
    videos.find((item) => item.id !== film?.id) ||
    film;

  return (
    <div className="editorial-page about-page">
      <Seo
        title="About — Big Day"
        description="A design-led approach to video editing, visual storytelling, and post-production."
      />

      <PageHero
        theme="light"
        kicker={content.about.kicker}
        title={
          <>
            {content.about.headlineLine1} <em>{content.about.headlineEmphasis}</em>
          </>
        }
        lead={content.about.lead}
        index="ABOUT / BIG DAY"
        film={heroFilm}
        status={status}
        filmLabel="From the studio"
      />

      <section className="about-evolution" data-theme="dark">
        <div className="about-evolution__intro">
          <p className="editorial-eyebrow">
            <span aria-hidden="true" /> A creative evolution
          </p>
          <h2>
            {content.about.evolutionTitle}
            <br />
            <em>{content.about.evolutionEmphasis}</em>
          </h2>
        </div>
        <p className="about-evolution__copy">{content.about.evolutionCopy}</p>
        <ol className="about-evolution__path">
          <li>
            <span className="mono">01</span>
            <strong>Graphic design</strong>
          </li>
          <li>
            <span className="mono">02</span>
            <strong>UX design</strong>
          </li>
          <li>
            <span className="mono">03</span>
            <strong>Video editing</strong>
          </li>
        </ol>
      </section>

      <section className="about-film" data-theme="light">
        <div className="about-film__copy">
          <p className="editorial-eyebrow editorial-eyebrow--light">
            In the work
          </p>
          <h2>
            Every cut is a sequence of <em>decisions.</em>
          </h2>
          <p>
            What to hold. What to leave out. Where a pause can speak, and where
            the picture needs to move. The edit is built around those
            choices—not a formula.
          </p>
          <Link to="/work" className="vf-link">
            Explore the work <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <Link
          to={film ? `/work/${film.id}` : "/work"}
          className="about-film__image"
          data-orientation={film ? getOrientation(film) : "landscape"}
          style={film && getOrientation(film) !== "portrait" ? { aspectRatio: getAspectCss(film) } : undefined}
          aria-label={
            film
              ? `View ${film.title || "selected film"}`
              : "Explore published work"
          }
        >
          {film ? (
            <SmartVideo project={film} className="about-film__video" threshold={0.08} rootMargin="120px" />
          ) : (
            <div
              className={`about-film__empty ${status === "loading" ? "vf-skeleton" : ""}`}
              role={status === "error" ? "alert" : status === "loading" ? "status" : undefined}
            >
              {status === "error"
                ? "Published work could not be loaded."
                : status === "loading"
                  ? "Loading published work…"
                  : "Explore the published work archive."}
            </div>
          )}
          {film && (
            <span className="about-film__caption">
              <span>{film.title || "Selected film"}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          )}
        </Link>
      </section>

      <section className="about-principles" data-theme="light">
        <p className="editorial-eyebrow editorial-eyebrow--light">
          A few principles
        </p>
        <div className="about-principles__grid">
          <article>
            <span className="mono">01</span>
            <h3>Story first</h3>
            <p>Every sequence earns its place by moving the idea forward.</p>
          </article>
          <article>
            <span className="mono">02</span>
            <h3>Design with intent</h3>
            <p>
              Composition, pace, and visual hierarchy all work together.
            </p>
          </article>
          <article>
            <span className="mono">03</span>
            <h3>Finish with care</h3>
            <p>
              Picture, sound, and agreed formats are part of the same edit.
            </p>
          </article>
        </div>
      </section>

      <section className="editorial-close editorial-close--dark" data-theme="dark">
        <div>
          <p className="editorial-eyebrow">
            <span aria-hidden="true" /> A project begins with a conversation
          </p>
          <h2>
            Let&apos;s find the
            <br />
            <em>right cut.</em>
          </h2>
        </div>
        <Link to="/contact" className="vf-link">
          Start a project <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
