/**
 * Project library for the 13 films delivered in December 2026.
 *
 * Purpose: when an administrator selects one of these MP4 files in Admin → Upload,
 * the form is pre-filled from this library so the film is published with correct,
 * consistent details without retyping. Nothing here is written to Firestore by
 * itself, and nothing is shown publicly unless the administrator uploads and
 * publishes the file.
 *
 * Sources: the four Gemini analyses, Frame-Manifest.csv and the 370 extracted
 * reference frames. Descriptions state only what the footage shows. They do not
 * claim client outcomes, testimonials, statistics or the studio's exact role;
 * those are for the studio to add.
 *
 * `accent` / `palette` were sampled from each film's own frames (see the project
 * notes), so every project page can carry its own colour world.
 */

/** @typedef {"flagship"|"selected"|"social"|"archive"} Tier */

export const PROJECT_LIBRARY = [
  {
    vf: "VF-003",
    file: "OptimAI.mp4",
    title: "OptimAI Network — Decentralised AI",
    client: "OptimAI Network",
    category: "Motion Design",
    orientation: "landscape",
    tier: "flagship",
    accent: "#74f235",
    palette: ["#74f235", "#35f235", "#0b140a"],
    tags: ["Motion graphics", "Kinetic type", "AI", "Web3"],
    description:
      "A 31-second motion spot positioning OptimAI Network as a decentralised alternative to centralised AI. Kinetic typography, a restrained black-and-green palette and a closing tunnel sequence carry the argument.",
    suggest: { featured: true, pages: ["home", "work", "services"], slot: { section: "home", position: "hero" } },
    review: ["Confirm clearance to show the partner and ecosystem marks that appear on screen."],
  },
  {
    vf: "VF-013",
    file: "Zidex Tech.mp4",
    title: "Zidex Technologies — HydroSync",
    client: "Zidex Technologies",
    category: "Explainer",
    orientation: "landscape",
    tier: "flagship",
    accent: "#35d2f2",
    palette: ["#35d2f2", "#3593f2", "#06222d"],
    tags: ["Technical explainer", "3D molecular", "Industrial", "Water treatment"],
    description:
      "A technical explainer for HydroSync, a water-treatment technology. Aerial industrial footage, 3D molecular renders and reaction visuals move from everyday industry to a clear product claim.",
    suggest: { featured: true, pages: ["home", "work"], slot: { section: "home", position: "featured" } },
    review: ["Confirm the company and domain spelling shown on screen.", "Confirm rights to the stock and aerial footage."],
  },
  {
    vf: "VF-001",
    file: "Helicode.mp4",
    title: "Helicode — Launch Explainer",
    client: "Helicode",
    category: "Explainer",
    orientation: "landscape",
    tier: "flagship",
    accent: "#5435f2",
    palette: ["#5435f2", "#35b3f2", "#0d0a2b"],
    tags: ["Explainer", "B2B", "Motion graphics", "Hiring & payroll"],
    description:
      "A one-minute launch explainer for a global hiring and payroll platform. Stock footage, 2D motion graphics and UI overlays in indigo, violet and cyan move from the problem to partner proof and a closing call to action.",
    suggest: { featured: true, pages: ["home", "work"], slot: null },
    review: ["Confirm with the client that this is the final approved cut.", "Confirm clearance for the partner logo and any stock assets."],
  },
  {
    vf: "VF-005",
    file: "Celebrationsng.mp4",
    title: "Celebrations — Four Fridays",
    client: "Celebrations",
    category: "Commercial",
    orientation: "portrait",
    tier: "flagship",
    accent: "#f23535",
    palette: ["#f23535", "#f29335", "#e9c6c9"],
    tags: ["Vertical ad", "3D gift renders", "Retail", "Seasonal"],
    description:
      "A vertical retail campaign for a Nigerian gifting store: gold ribbons, 3D gift boxes and calendar reveals build to a four-Friday Christmas promotion and a closing mobile storefront.",
    suggest: { featured: true, pages: ["home", "work"], slot: null },
    review: ["The promotion dates are seasonal; present it as campaign work.", "Confirm the campaign is cleared for portfolio use."],
  },
  {
    vf: "VF-007",
    file: "Video Documentary ad 1.mp4",
    title: "Newkroo — Women's Padel Challenge",
    client: "Newkroo",
    category: "Documentary",
    orientation: "portrait",
    tier: "flagship",
    accent: "#3593f2",
    palette: ["#3593f2", "#f27435", "#2b241d"],
    tags: ["Documentary", "Event promo", "Vertical", "Film grain"],
    description:
      "A documentary-style vertical promo for a women's padel event in Lagos. Sepia film-grain vignettes about how people meet give way to vivid court footage and a ticketing call to action.",
    suggest: { featured: true, pages: ["home", "work"], slot: null },
    review: ["Confirm the event date shown on screen matches the narration.", "Confirm rights for the store badges and footage."],
  },
  {
    vf: "VF-012",
    file: "We hold a hand Ad.mp4",
    title: "We Hold a Hand — Employability Campaign",
    client: "We Hold a Hand",
    category: "Corporate",
    orientation: "landscape",
    tier: "selected",
    accent: "#f29335",
    palette: ["#f23535", "#f29335", "#2a2118"],
    tags: ["Campaign", "Remote work", "Education", "Stock footage"],
    description:
      "A just-under-two-minute campaign on remote-work employability readiness, built from warm interior stock footage with bold captions and green, red and amber graphics.",
    suggest: { featured: false, pages: ["work"], slot: null },
    review: ["Confirm stock-footage licensing."],
  },
  {
    vf: "VF-009",
    file: "Video Ad 2.mp4",
    title: "ExPET Hub — XP Currency",
    client: "ExPET Hub",
    category: "Promotional Video",
    orientation: "portrait",
    tier: "selected",
    accent: "#35f2d2",
    palette: ["#35f2d2", "#c9a227", "#04221f"],
    tags: ["Vertical ad", "3D coin renders", "Fintech", "UI motion"],
    description:
      "A vertical product ad explaining an in-platform pay-as-you-go currency. Metallic gold-and-jade 3D coin renders and phone UI sequences lead to a wallet-funding call to action.",
    suggest: { featured: false, pages: ["work"], slot: null },
    review: ["Confirm the prices and bundle details shown on screen are current."],
  },
  {
    vf: "VF-008",
    file: "BRAND INTRO EXPET HUB.mp4",
    title: "ExPET Hub — Brand Introduction",
    client: "ExPET Hub",
    category: "Promotional Video",
    orientation: "portrait",
    tier: "social",
    accent: "#35f2d2",
    palette: ["#35f2d2", "#f27435", "#062a26"],
    tags: ["Vertical ad", "Brand intro", "App UI", "Trading"],
    description:
      "A vertical brand introduction for a trading-signals platform: an extruded logo reveal, phone interface walkthroughs and pricing cards on a dark teal ground.",
    suggest: { featured: false, pages: ["work"], slot: null },
    review: ["Confirm the preferred brand spelling shown on screen.", "Confirm rights for stock clips and store badges."],
  },
  {
    vf: "VF-010",
    file: "VIDEO AD 4(1).mp4",
    title: "ExPET Hub — Expert Provider Recruitment",
    client: "ExPET Hub",
    category: "Promotional Video",
    orientation: "portrait",
    tier: "social",
    accent: "#35f2f2",
    palette: ["#35f2f2", "#35d2f2", "#06201f"],
    tags: ["Vertical ad", "Recruitment", "Social DM motif", "UI motion"],
    description:
      "A vertical recruitment ad inviting experienced traders to become paid providers. Social-notification overlays, chart cutaways and wallet screens build to a credit-alert payoff.",
    suggest: { featured: false, pages: ["work"], slot: null },
    review: ["Confirm whether the sample figures on screen need a disclaimer.", "Confirm rights for the stock and stage footage.", "VF-010 and VF-011 appear to be the same film. Publish only one."],
  },
  {
    vf: "VF-006",
    file: "Missed-Call Text-Back.mp4",
    title: "Octo Partners — Missed-Call Text-Back",
    client: "Octo Partners",
    category: "Promotional Video",
    orientation: "portrait",
    tier: "social",
    accent: "#3574f2",
    palette: ["#3574f2", "#f2b335", "#06102a"],
    tags: ["Vertical ad", "Direct response", "Automation", "SMS demo"],
    description:
      "A direct-response vertical ad for an automated missed-call text-back service, using a sample plumbing scenario. Stock trade footage gives way to an animated phone and SMS booking sequence.",
    suggest: { featured: false, pages: ["work", "services"], slot: null },
    review: ["Confirm the sample business name and figures shown are acceptable to publish.", "Contact details appear on the closing card."],
  },
  {
    vf: "VF-004",
    file: "Baby Diary Insta.mp4",
    title: "Baby Diary — Back to School",
    client: "Baby Diary",
    category: "Social Media Content",
    orientation: "portrait",
    tier: "social",
    accent: "#f29335",
    palette: ["#f29335", "#8fb8e8", "#3a2a1c"],
    tags: ["Vertical ad", "Skincare", "Social"],
    description:
      "A vertical social ad for a children's skincare range, framed around the back-to-school checklist parents tend to complete without skincare.",
    suggest: { featured: false, pages: ["work"], slot: null },
    review: ["Confirm this is the final master before featuring it."],
  },
  {
    vf: "VF-002",
    file: "NIBF 2.mp4",
    title: "Nigeria International Book Fair 2026",
    client: "Nigeria International Book Fair",
    category: "Event Promo",
    orientation: "landscape",
    tier: "archive",
    accent: "#3554f2",
    palette: ["#3554f2", "#d62839", "#0a0c3b"],
    tags: ["Event promo", "Broadcast graphics", "25th anniversary"],
    description:
      "A promo for the 25th-anniversary edition of the Nigeria International Book Fair, covering audience callouts, dates, venue, conference theme, programme highlights and registration.",
    suggest: { featured: false, pages: ["work"], slot: null },
    review: ["The event dates (May 2026) have passed; present it as archive work."],
  },
  {
    vf: "VF-011",
    file: "VIDEO AD 4.mp4",
    title: "ExPET Hub — Expert Provider Recruitment (duplicate)",
    client: "ExPET Hub",
    category: "Promotional Video",
    orientation: "portrait",
    tier: "archive",
    accent: "#35f2f2",
    palette: ["#35f2f2", "#35d2f2", "#06201f"],
    tags: [],
    description: "",
    duplicateOf: "VF-010",
    suggest: { featured: false, pages: [], slot: null },
    review: [
      "DO NOT PUBLISH: all 26 sampled frames are pixel-identical to VF-010, and duration and size match. Confirm with a file hash, then use only one.",
    ],
  },
];

const byKey = new Map();

/** "VIDEO AD 4(1).mp4" → "videoad41" (so "VIDEO AD 4.mp4" stays distinct). */
export function normalizeFileKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,4}$/i, "")
    .replace(/[^a-z0-9]/g, "");
}

PROJECT_LIBRARY.forEach((entry) => byKey.set(normalizeFileKey(entry.file), entry));

export function findLibraryEntry(fileName) {
  return byKey.get(normalizeFileKey(fileName)) || null;
}

export function getLibraryEntryByVf(vf) {
  return PROJECT_LIBRARY.find((entry) => entry.vf === vf) || null;
}

/**
 * Turn a library entry into the editable fields of an upload-queue item.
 * Returns only fields the administrator may still change; it never overrides
 * anything the file itself reveals (duration, resolution, measured orientation).
 */
export function libraryPrefill(entry) {
  if (!entry) return null;
  const pages = new Set(entry.suggest?.pages || []);
  return {
    libraryKey: entry.vf,
    title: entry.title,
    client: entry.client,
    category: entry.category,
    description: entry.description,
    tags: [...entry.tags],
    accent: entry.accent,
    featured: Boolean(entry.suggest?.featured),
    pageVisibility: {
      home: pages.has("home"),
      services: pages.has("services"),
      work: pages.has("work"),
      about: pages.has("about"),
      insights: pages.has("insights"),
      contact: pages.has("contact"),
    },
    review: [...(entry.review || [])],
    duplicateOf: entry.duplicateOf || null,
  };
}
