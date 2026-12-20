import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Seo from "../components/Seo";
import SmartVideo from "../components/SmartVideo";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import useMediaPlacements, { resolvePlacedVideo } from "../hooks/useMediaPlacements.js";
import useSiteContent from "../hooks/useSiteContent.js";
import { VIEWPORT_ONCE, heroContainer, heroItem, staggerContainer, staggerItem } from "../utils/motion";
import "../styles/pages/editorialPages.css";

export default function Services() {
  const content = useSiteContent();
  const placements = useMediaPlacements();
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    let active = true;
    getVideos()
      .then((items) => {
        if (active) setVideos(selectPublicVideos(items, "services"));
      })
      .catch((error) => console.error("Services media load failed:", error));
    return () => { active = false; };
  }, []);

  const serviceFilm = resolvePlacedVideo(videos, placements, "servicesHero", "services");

  return (
    <div className="editorial-page services-page">
      <Seo
        title="Services — Big Day"
        description="Commercial editing, short-form content, motion titles, and finishing shaped around the brief."
      />

      <header className="editorial-hero editorial-hero--dark" data-theme="dark">
        <div className="editorial-hero__media" aria-hidden="true">
          {serviceFilm ? (
            <SmartVideo project={serviceFilm} className="editorial-hero__video" threshold={0.08} rootMargin="120px" />
          ) : (
            <div className="editorial-hero__media-fallback" />
          )}
          <div className="editorial-hero__scrim" />
        </div>
        <motion.div
          variants={heroContainer}
          initial="hidden"
          animate="show"
          className="editorial-hero__top"
        >
          <motion.p className="editorial-eyebrow" variants={heroItem}>
            <span aria-hidden="true" /> How the work gets made
          </motion.p>
          <motion.h1 variants={heroItem}>
            From footage
            <br />
            to <em>feeling.</em>
          </motion.h1>
        </motion.div>

        <div className="editorial-hero__bottom">
          <p>
            Editing and post-production for films that need a clear idea, a
            considered pace, and a confident finish.
          </p>
          <span className="editorial-index mono">
            SERVICES / 01—{String(content.services.length).padStart(2, "0")}
          </span>
        </div>
      </header>

      <section
        className="editorial-offers"
        data-theme="light"
        aria-label="Editing and post-production services"
      >
        {content.services.map((offer) => (
          <article id={offer.id} className="editorial-offer" key={offer.id}>
            <span className="editorial-offer__number mono">{offer.number}</span>
            <div className="editorial-offer__main">
              <h2>{offer.name}</h2>
              <p>{offer.summary}</p>
            </div>
            <ul>
              {(offer.includes || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="editorial-offer__actions">
              <Link
                to={
                  offer.workCategory
                    ? `/work?category=${encodeURIComponent(offer.workCategory)}`
                    : "/work"
                }
                aria-label={`View ${offer.name} examples`}
                className="vf-link"
              >
                Related work <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link
                to={`/contact?service=${encodeURIComponent(offer.name)}`}
                className="editorial-offer__enquire mono"
              >
                Enquire <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="editorial-method" data-theme="dark">
        <p className="editorial-eyebrow">
          <span aria-hidden="true" /> A shared process
        </p>
        <h2>
          Clear at every
          <br />
          <em>stage of the cut.</em>
        </h2>
        <motion.ol
          className="editorial-method__steps"
          variants={staggerContainer}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT_ONCE}
        >
          <motion.li variants={staggerItem}>
            <span className="mono">01</span>
            <strong>Brief</strong>
            <p>Agree the audience, objective, footage, and deliverables.</p>
          </motion.li>
          <motion.li variants={staggerItem}>
            <span className="mono">02</span>
            <strong>Shape</strong>
            <p>Find the story and establish the edit direction.</p>
          </motion.li>
          <motion.li variants={staggerItem}>
            <span className="mono">03</span>
            <strong>Refine</strong>
            <p>Review the cut against the brief and develop the details.</p>
          </motion.li>
          <motion.li variants={staggerItem}>
            <span className="mono">04</span>
            <strong>Finish</strong>
            <p>Prepare the approved master in the agreed formats.</p>
          </motion.li>
        </motion.ol>
      </section>

      <section className="editorial-close" data-theme="light">
        <div>
          <p className="editorial-eyebrow editorial-eyebrow--light">
            The right next step starts with a brief
          </p>
          <h2>
            Have a project
            <br />
            to <em>shape?</em>
          </h2>
        </div>
        <Link to="/contact" className="vf-link">
          Tell us about it <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
