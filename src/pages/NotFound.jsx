import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Seo from "../components/Seo";
import "../styles/pages/notfound.css";

export default function NotFound() {
  return (
    <section className="notfound-page" data-theme="light">
      <Seo
        title="Page not found — Big Day"
        description="The requested page could not be found."
        noIndex
      />

      <div className="notfound-shell">
        <p className="eyebrow">404 / Route missing</p>
        <h1>
          This frame is <em>not in the cut.</em>
        </h1>
        <p className="notfound-desc">
          The page or project link you requested could not be found or is no
          longer available.
        </p>

        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Return Home
          </Link>
          <Link to="/work" className="btn btn-secondary">
            Browse Work
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
