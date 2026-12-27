import React from "react";
import { ArrowDownRight, ArrowUpRight, MessageCircle, Clapperboard, Scissors, Check } from "lucide-react";
import "../../styles/components/claritySection.css";

const claritySteps = [
  { number: "01", title: "Brief", description: "Align on the purpose.", detail: "Clarify the audience, intended message, deliverables and references before the edit begins.", icon: MessageCircle },
  { number: "02", title: "Select", description: "Find the story.", detail: "Review the supplied footage and identify the moments, structure and pacing that carry the idea.", icon: Clapperboard },
  { number: "03", title: "Edit", description: "Build the cut.", detail: "Shape picture, sound and any agreed motion elements into a coherent first edit for review.", icon: Scissors },
  { number: "04", title: "Finish", description: "Refine for delivery.", detail: "Apply agreed revisions, finish the picture and sound, then prepare the requested formats.", icon: Check },
];
const ClaritySection = () => <section className="section clarity-section section-light" id="clarity" aria-labelledby="clarity-section-title"><div className="clarity-section__ambient" aria-hidden="true" /><div className="clarity-section__inner section-container">
  <div className="clarity-section__header"><div className="clarity-section__meta"><span className="clarity-section__number mono">04</span><span className="clarity-section__eyebrow eyebrow">The edit process</span></div><div className="clarity-section__header-line divider-soft" /><div className="clarity-section__heading-wrap"><h2 id="clarity-section-title" className="clarity-section__title">A considered route to the final cut.</h2><p className="clarity-section__intro">A clear workflow keeps the creative decisions focused and the delivery expectations aligned.</p></div></div>
  <div className="clarity-section__process">{claritySteps.map((step, index) => { const Icon = step.icon; const isLast = index === claritySteps.length - 1; return <article className={`clarity-card ${isLast ? "clarity-card--last" : ""}`} key={step.number}><div className="clarity-card__top"><span className="clarity-card__number mono">{step.number}</span><Icon className="clarity-card__icon" strokeWidth={1.5} aria-hidden="true" /></div><div className="clarity-card__content"><h3 className="clarity-card__title">{step.title}</h3><p className="clarity-card__description">{step.description}</p><p className="clarity-card__detail">{step.detail}</p></div><div className="clarity-card__footer"><span className="clarity-card__footer-line" /><span className="clarity-card__footer-label mono">{isLast ? "Delivery" : "Next step"}</span><span className="clarity-card__arrow">{isLast ? <ArrowUpRight size={18} aria-hidden="true" /> : <ArrowDownRight size={18} aria-hidden="true" />}</span></div></article>; })}</div>
  <div className="clarity-section__bottom"><div className="clarity-section__bottom-mark"><span /><span /><span /></div><p className="clarity-section__bottom-copy">One brief. A purposeful edit. A finished film ready for its intended audience.</p></div>
</div></section>;
export default ClaritySection;
