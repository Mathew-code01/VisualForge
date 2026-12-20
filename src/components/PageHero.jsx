import { motion } from "framer-motion";
import HeroScreen from "./home/HeroScreen";
import { heroContainer, heroItem } from "../utils/motion";
import "../styles/pages/page-hero.css";

/**
 * Shared hero for inner pages. The page's own film (usually an admin-assigned
 * placement) is shown in the screening window next to a compact heading,
 * instead of a headline floating over empty space.
 */
export default function PageHero({
  theme = "dark",
  kicker,
  title,
  lead,
  index,
  film = null,
  status = "ready",
  filmLabel = "Featured film",
  children,
}) {
  return (
    <header className={`ph ph--${theme}`} data-theme={theme}>
      <div className="ph__grid">
        <motion.div
          className="ph__copy"
          variants={heroContainer}
          initial="hidden"
          animate="show"
        >
          {kicker && (
            <motion.p
              className={`editorial-eyebrow ${theme === "light" ? "editorial-eyebrow--light" : ""}`}
              variants={heroItem}
            >
              <span aria-hidden="true" /> {kicker}
            </motion.p>
          )}
          <motion.h1 variants={heroItem}>{title}</motion.h1>
          {lead && (
            <motion.p className="ph__lead" variants={heroItem}>
              {lead}
            </motion.p>
          )}
          {children && (
            <motion.div className="ph__actions" variants={heroItem}>
              {children}
            </motion.div>
          )}
          {index && <span className="ph__index mono">{index}</span>}
        </motion.div>

        <HeroScreen hero={film} status={status} label={filmLabel} />
      </div>
    </header>
  );
}
