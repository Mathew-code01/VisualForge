# Live Site Analysis — VisualForge

**Status:** Read-only. Public observation of https://bigdayma.com/ via a page-fetch tool. Because the site is a React SPA, the fetch captured only the shell/title; client-rendered content (routes, portfolio, videos) was not observable. Live observations are therefore **limited** and labelled `PARTIALLY VERIFIED` or `UNVERIFIED` where they cannot be confirmed from source.

---

## 1. Observed (verified from fetch)

| Item | Observation | Verification |
|---|---|---|
| Site title | "Big Day | Strategy, Design & Visual Storytelling" | VERIFIED (matches `index.html:16`) |
| Root URL | https://bigdayma.com/ | VERIFIED |
| OG image | `https://bigdayma.com/og-image.png` | VERIFIED (matches `index.html:119-121`) |
| Favicons present | `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, android chrome icons | VERIFIED (match `public/` assets and `index.html`) |
| PWA manifest | `site.webmanifest` referenced | VERIFIED (`index.html:91`) |

---

## 2. Not observable from fetch (SPA limitation)

The fetch returned only the page title; the React app renders client-side after JS execution, so the following could **not** be observed directly and must be inferred from source:

- Navigation menu items and structure
- Homepage sections (hero video, featured work, services, process, stats)
- Portfolio grid, category filters, individual project cards
- Video playback behaviour (Vimeo embed vs native MP4)
- Contact form and newsletter subscription
- Footer links and social icons
- Responsive presentation
- Individual shareable portfolio URLs
- Admin login page (public route `/admin-login` exists in source but was not visited)

These are marked `UNVERIFIED (live)` but `VERIFIED (source)`.

---

## 3. Public video presentation — inferred from source (not observed live)

| Question | Source-based inference | Live verification |
|---|---|---|
| Are videos embedded? | Yes — Vimeo iframe (`player.vimeo.com`) and/or native `<video>` via `SmartVideo.jsx` / `WorkDetail.jsx` | UNVERIFIED |
| Are videos hosted externally? | Yes — Publitio and Vimeo; no Firebase Storage video files | UNVERIFIED |
| Are previews/thumbnails used? | Yes — `thumbnail` field; client-generated 160×90 canvas or Publitio `url_thumbnail` | UNVERIFIED |
| Dedicated page per video? | Yes — `/work/:id` via `WorkDetail.jsx` | UNVERIFIED |
| Shareable portfolio links? | Yes — each project links to `/work/${project.id}` | UNVERIFIED |
| Category grouping? | Yes — `category` field + client filter on `/work` | UNVERIFIED |
| Navigation between samples? | Prev/Next links on `WorkDetail`; grid on `Work` | UNVERIFIED |

---

## 4. Live vs source — areas requiring manual verification

The following should be checked by opening the live site in a browser (read-only, no interaction with admin):

1. Open https://bigdayma.com/ and confirm the SPA hydrates (title, header, nav).
2. Navigate to `/work`, `/about`, `/contact`, `/services`, `/insights` and confirm routes render (React Router history vs direct URL — the Express backend does not serve these routes; the SPA fallback must be handled by the production host).
3. Open a `/work/:id` project and confirm video plays (Vimeo iframe or MP4).
4. Test a direct URL to `/work/<id>` (refresh) to confirm the host serves `index.html` (SPA fallback).
5. Confirm `/admin-login` is reachable (do not attempt to log in).
6. Confirm video thumbnails load and playback is responsive.

None of these were performed by the audit beyond the initial title fetch.
