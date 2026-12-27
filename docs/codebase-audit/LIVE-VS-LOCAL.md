# Live vs Local — VisualForge

**Status:** Read-only comparison. Live observations are limited (SPA fetch returned only the page title). Source observations are VERIFIED from code.

---

## 1. Pages: production vs local

| Page | Local route | Source | Observed live? | Status |
|---|---|---|---|---|
| Homepage | `/` | `Home.jsx` | Title only (SPA shell) | PARTIALLY VERIFIED |
| Services | `/services` | `Services.jsx` | Not observed | UNVERIFIED (live) |
| Work / portfolio | `/work` | `Work.jsx` | Not observed | UNVERIFIED (live) |
| Work detail | `/work/:id` | `WorkDetail.jsx` | Not observed | UNVERIFIED (live) |
| Insights | `/insights` | `Insights.jsx` | Not observed | UNVERIFIED (live) |
| About | `/about` | `About.jsx` | Not observed | UNVERIFIED (live) |
| Contact | `/contact` | `Contact.jsx` | Not observed | UNVERIFIED (live) |
| 404 | `*` | `NotFound.jsx` | Not observed | UNVERIFIED (live) |
| Admin login | `/admin-login` | `AdminLogin.jsx` | Not visited (read-only rule) | UNVERIFIED (live) |
| Admin upload | `/admin-upload` | `AdminUpload.jsx` | Not visited (read-only rule) | UNVERIFIED (live) |
| Admin videos | `/admin-videos` | `AdminVideos.jsx` | Not visited (read-only rule) | UNVERIFIED (live) |

---

## 2. Confirmed differences (source vs live title metadata)

| Item | Local source | Live observation | Difference |
|---|---|---|---|
| Page title | "Big Day | Strategy, Design & Visual Storytelling" (`index.html:16`) | Same title observed | None |
| OG image | `https://bigdayma.com/og-image.png` (`index.html:119`) | Same URL in meta | None |
| OG URL | `https://bigdayma.com/` | Matches live root | None |

---

## 3. Inferred differences (source → likely production behaviour)

| Area | Local source implementation | Live behaviour (inferred) | Confidence |
|---|---|---|---|
| API base | `VITE_BACKEND_URL=https://visualforge-backend.onrender.com` (`.env:9`) | Production calls Render backend | HIGH |
| Dev API proxy | `/api` → `http://localhost:3000` (`vite.config.js`) | Not applicable in production | HIGH |
| SPA fallback | `_redirects`: `/* /index.html 200` | Production host must serve `index.html` for all routes | MEDIUM (host config not in repo) |
| Video hosting | Publitio (<100MB) / Vimeo (>=100MB) | Same external hosts (source-driven) | HIGH |
| Auth | Firebase Auth + admin claim | Same (source-driven) | HIGH |

---

## 4. Features present locally but not confirmed live

| Feature | Source evidence | Live status |
|---|---|---|
| Category-filtered portfolio grid | `Work.jsx:157-167` | UNVERIFIED |
| Individual project detail pages | `WorkDetail.jsx`, route `/work/:id` | UNVERIFIED |
| Vimeo / Publitio video playback | `SmartVideo.jsx`, `WorkDetail.jsx` | UNVERIFIED |
| Contact form (frontend-only) | `Contact.jsx:209-212` | UNVERIFIED |
| Newsletter subscription (frontend-only) | `Insights.jsx:458-474` | UNVERIFIED |
| Admin login / dashboard | `AdminLogin.jsx`, `AdminUpload.jsx`, `AdminVideos.jsx` | Not checked (read-only rule) |

---

## 5. Features that may be production-only

None identified in source. Everything in the local `src/` is candidate production code (the `dist/` build exists, indicating a production build was produced at some point, `8/9/2026`). No feature flags or environment-gated features found in source.

---

## 6. Unverified behaviour (requires live browser inspection)

- Whether the production host correctly serves the SPA fallback for direct URL access to `/work/:id`, `/services`, etc.
- Whether the Render backend (`visualforge-backend.onrender.com`) is reachable and responding to `/api/*` endpoints.
- Whether videos actually play on the live site (Vimeo/Publitio embeds).
- Whether the live portfolio matches the Firestore `videos` collection content (cannot compare without DB access).
- Whether design/visuals match the source CSS (no visual diff possible from source alone).

---

## 7. Summary of confidence

| Aspect | Confidence | Basis |
|---|---|---|
| Repo is hybrid React+Vite + Express backend | VERIFIED | Directory listing, `package.json`, `vite.config.js`, `server/index.js` |
| Firebase Auth / Firestore / Publitio / Vimeo | VERIFIED | Source imports and config |
| Routes and endpoints | VERIFIED | `src/main.jsx`, `server/index.js` |
| Live site page content beyond title | UNVERIFIED | SPA client-rendered; fetch returned title only |
| Production/backend operational status | UNVERIFIED | Not probed (read-only rule) |
