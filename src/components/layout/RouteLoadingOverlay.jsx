import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import logoBlack from "../../assets/BIG DAY LOGO-01.png";
import "../../styles/route-loading.css";

/**
 * Full-viewport branded loading overlay rendered in a portal on document.body
 * so ancestor transforms or page transitions can never trap it inside <main>.
 *
 * Visibility duration is strictly driven by React <Suspense> route readiness:
 * the overlay unmounts the moment the destination route chunk renders.
 * `delayMs` only prevents a flash on already-cached instant transitions.
 */
export default function RouteLoadingOverlay({
  label = "Preparing the page",
  delayMs = 120,
  immediate = false,
}) {
  const [visible, setVisible] = useState(immediate || delayMs <= 0);

  useEffect(() => {
    if (immediate || delayMs <= 0) {
      setVisible(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, immediate]);

  if (!visible) return null;

  const content = (
    <div
      className="route-loading route-loading--overlay"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="route-loading__ambient" aria-hidden="true" />
      <div className="route-loading__shell">
        <div className="route-loading__brand">
          <img src={logoBlack} alt="Big Day" className="route-loading__logo" />
          <span className="route-loading__eyebrow mono">
            Visual Storytelling &amp; Post-Production
          </span>
        </div>

        <div className="route-loading__track" aria-hidden="true">
          <span className="route-loading__bar" />
        </div>

        <div className="route-loading__skeleton" aria-hidden="true">
          <div className="route-loading__stage" />
          <div className="route-loading__copy">
            <span />
            <span />
            <span />
          </div>
        </div>

        <span className="route-loading__label mono">{label}</span>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(content, document.body);
  }
  return content;
}
