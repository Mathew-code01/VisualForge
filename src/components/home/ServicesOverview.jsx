import { motion } from "framer-motion";
import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Film, Scissors, WandSparkles, AudioLines } from "lucide-react";
import "../../styles/components/servicesOverview.css";

const EASE = [0.16, 1, 0.3, 1];
const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } } };
const SERVICES = [
  { icon: Scissors, title: "Video editing", description: "Shape supplied footage into a clear, considered story." },
  { icon: Film, title: "Promotional films", description: "Edit brand and campaign films around the message and audience." },
  { icon: WandSparkles, title: "Motion graphics", description: "Use titles and motion to support the story and strengthen clarity." },
  { icon: AudioLines, title: "Finishing", description: "Bring picture, colour and sound together for a polished delivery." },
];
export default function ServicesOverview({ shouldReduceMotion }) {
  const motionProps = shouldReduceMotion ? {} : { initial: "hidden", whileInView: "show", viewport: { once: true, margin: "-120px" } };
  return <section className="section services-overview theme-dark" data-theme="dark"><div className="container">
    <motion.div className="services-overview__header" variants={fadeUp} {...motionProps}>
      <span className="eyebrow">Post-production</span><h2>From raw footage to a finished story.</h2>
      <p>Editing and post-production shaped around the purpose of each film—from the first assembly to the final delivery.</p>
    </motion.div>
    <div className="services-overview__grid">{SERVICES.map(({ icon, title, description }) => <motion.article key={title} className="services-card" variants={fadeUp} {...motionProps}>
      <div className="services-card__icon">{createElement(icon, { size: 28, "aria-hidden": true })}</div><h3>{title}</h3><p>{description}</p>
      <Link to="/services" className="services-card__link">Explore services <ArrowRight size={18} aria-hidden="true" /></Link>
    </motion.article>)}</div>
  </div></section>;
}
