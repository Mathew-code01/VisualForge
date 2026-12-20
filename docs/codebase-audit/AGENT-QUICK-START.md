# Agent Quick Start — VisualForge

**For:** Future AI coding agents working on the VisualForge codebase.
**Repository:** `C:\Users\MATTHEW\Desktop\larryk` (branch `main`).
**Status:** Read-only audit output. Source code is authoritative; this document is a map, not a replacement for inspecting the actual files.

---

## Project identity

VisualForge is the public website and administration platform for **Big Day**, a video-editing / visual-storytelling studio (live at https://bigdayma.com/). Visitors browse services and a portfolio of videos, watch samples, and contact the studio. An authenticated admin dashboard lets the owner upload and manage video assets.

---

## Architecture at a glance

| Layer | Technology | Key files |
|---|---|---|
| Frontend | React 18 + Vite 7.1.5 SPA, React Router DOM | `src/main.jsx`, `src/pages/*`, `src/components/*` |
| Styling | Plain CSS (no framework) | `src/styles/theme.css`, `layout.css`, `globals.css`, per-component/page CSS |
| Routing | `createBrowserRouter` | `src/main.jsx:30-63` |
| Backend | Express 5 (Node.js), port 3000 local / Render prod | `server/index.js`, `server/functions/*` |
| Database | Firebase Firestore (NoSQL), collection `videos` | `src/firebase/config.js`, `uploadVideo.js` |
| Auth | Firebase Auth email/password + `admin` custom claim | `src/context/AuthContext.jsx`, `server/middleware/auth.js` |
| Media | Publitio (<100 MB) / Vimeo (>=100 MB); metadata in Firestore | `server/functions/uploadPublitio.js`, `uploadVimeo.js` |
| Proxy | Vite `/api` → `http://localhost:3000` | `vite.config.js:7-9` |

**This is NOT Laravel.** No `composer.json`, `artisan`, `app/`, `database/`, `bootstrap/`.

---

## Important source locations

### Application entry points
- `index.html` — browser entry; loads Google Fonts; hardcodes Firebase client config + exposes `window.db`, `window.storage`, `window.firebaseAuth` globally
- `src/main.jsx` — React root, `AuthProvider`, browser router with ALL routes
- `server/index.js` — Express backend entry; mounts `/api/*` routes; listens on `PORT` (default 3000)

### Frontend routes (`src/main.jsx:30-63`)
| Route | Page | Auth |
|---|---|---|
| `/` | `src/pages/Home.jsx` | Public |
| `/services` | `src/pages/Services.jsx` | Public |
| `/work` | `src/pages/Work.jsx` | Public |
| `/work/:id` | `src/pages/WorkDetail.jsx` | Public |
| `/insights` | `src/pages/Insights.jsx` | Public |
| `/about` | `src/pages/About.jsx` | Public |
| `/contact` | `src/pages/Contact.jsx` | Public |
| `/admin-login` | `src/pages/AdminLogin.jsx` | Public (login) |
| `/admin-upload` | `src/pages/AdminUpload.jsx` | `isAdmin` via `ProtectedRouteWrapper` |
| `/admin-videos` | `src/pages/AdminVideos.jsx` | `isAdmin` via `ProtectedRouteWrapper` |
| `*` | `src/pages/NotFound.jsx` | Public |

### Admin routes / auth
- Login: `src/pages/AdminLogin.jsx`
- Route guard: `src/components/ProtectedRouteWrapper.jsx`
- Auth state: `src/context/AuthContext.jsx`, `src/context/useAuth.js`
- Backend auth middleware: `server/middleware/auth.js` (`checkAdmin`) — **declared but not applied to mounted upload route**
- Admin provisioning: `server/setAdmin.js` (hardcoded UID)

### Backend API routes (`server/index.js`)
| Method | Endpoint | Handler |
|---|---|---|
| GET | `/api/getPublitioUsage` | `server/functions/getPublitioUsage.js` |
| GET | `/api/getPublitioDetails/:id` | inline in `index.js` |
| POST | `/api/uploadPublitio` | `server/functions/uploadPublitio.js` (**no auth on mounted route**) |
| DELETE | `/api/deletePublitio/:id` | `server/functions/deletePublitio.js` |
| GET | `/api/getVimeoUsage` | `server/functions/getVimeoUsage.js` |
| POST | `/api/uploadVimeo` | `server/functions/uploadVimeo.js` |
| POST | `/api/deleteVimeo` | `server/functions/deleteVimeo.js` |

### Frontend pages
`src/pages/Home.jsx`, `Work.jsx`, `WorkDetail.jsx`, `About.jsx`, `Contact.jsx`, `Insights.jsx`, `Services.jsx`, `NotFound.jsx`, `AdminLogin.jsx`, `AdminUpload.jsx`, `AdminVideos.jsx`

### Shared components
`src/components/layout/SiteHeader.jsx`, `SiteFooter.jsx`; `src/components/SmartVideo.jsx` (video playback); `src/components/admin/AdminShared.jsx` (CATEGORIES, WEBSITE_SECTIONS, UI primitives)

### Backend controllers / handlers
`server/functions/uploadPublitio.js`, `uploadVimeo.js`, `deletePublitio.js`, `deleteVimeo.js`, `getPublitioUsage.js`, `getVimeoUsage.js`; `server/middleware/auth.js`

### Models / schema
Firestore is schemaless; logical schema in:
- `src/firebase/videoSchema.js` (`DEFAULT_VIDEO_CONTROL`)
- `src/firebase/uploadVideo.js` (write shape)
- `DATABASE-SCHEMA.md`, `DATABASE-ERD.md`

### Migrations
None. `src/firebase/migrateVideos.js` backfills defaults on existing docs (run via AdminUpload "Run Migration").

### Services
- `src/firebase/config.js` — Firebase client init (`auth`, `db`, `storage`)
- `src/firebase/uploadVideo.js` — upload/delete/metadata/recovery
- `src/firebase/deleteVideo.js` — cloud + Firestore delete
- `src/firebase/getVideos.js` — Firestore list
- `src/firebase/useStorageUsage.js` — usage meters hook
- `src/utils/processVideo.js` — client thumbnail + metadata extraction

### Storage configuration
- `src/firebase/config.js` — `getStorage` initialised (unused for video; media on Publitio/Vimeo)
- `server/firebaseAdmin.js` — Firebase Admin SDK (`db` export)

### Authentication
- `src/firebase/config.js` (`auth`)
- `src/context/AuthContext.jsx`
- `server/middleware/auth.js` (`checkAdmin`)
- `server/setAdmin.js`

### API clients
- `src/firebase/uploadVideo.js` (`uploadToPublitio` via XHR, `uploadToVimeo` via fetch + TUS PATCH)
- `src/firebase/deleteVideo.js` (fetch to backend delete endpoints)
- `src/firebase/useStorageUsage.js` (fetch to usage endpoints)

### Tests
None. No test framework, no test files (`TESTING-AND-DEVELOPMENT.md`).

### Build configuration
- `vite.config.js` (React plugin + `/api` proxy)
- `package.json` (scripts: `dev`, `build`, `lint`, `preview`)
- `server/package.json` (script: `start`)
- `eslint.config.js`

---

## Task-specific reading guide

### Redesigning the homepage
Read `PROJECT-OVERVIEW.md`, `FRONTEND-AND-DESIGN-SYSTEM.md`, `ARCHITECTURE.md`. Then inspect `src/pages/Home.jsx`, `src/components/home/*`, `src/layouts/MainLayout.jsx`, `src/components/layout/SiteHeader.jsx`, `SiteFooter.jsx`, and `src/styles/pages/home.css`. Homepage loads videos via `getVideos()` from `src/firebase/uploadVideo.js`.

### Redesigning the portfolio
Read `FRONTEND-AND-DESIGN-SYSTEM.md`, `MEDIA-AND-STORAGE.md`, `DATABASE-SCHEMA.md`, `ROUTES-AND-ENDPOINTS.md`. Inspect `src/pages/Work.jsx`, `src/pages/WorkDetail.jsx`, `src/components/SmartVideo.jsx`, `src/components/work/*`, `src/data/works.js` (hardcoded fallback; real data comes from Firestore), and the `videos` collection schema.

### Implementing video uploads
Read `MEDIA-AND-STORAGE.md`, `ADMIN-FUNCTIONALITY.md`, `AUTHENTICATION-AND-ADMIN.md`, `DATABASE-SCHEMA.md`. Inspect `src/pages/AdminUpload.jsx`, `src/firebase/uploadVideo.js`, `src/utils/processVideo.js`, `server/functions/uploadPublitio.js`, `uploadVimeo.js`, `server/index.js`. Note: mounted upload route lacks `checkAdmin` (security gap).

### Redesigning the admin dashboard
Read `AUTHENTICATION-AND-ADMIN.md`, `ADMIN-FUNCTIONALITY.md`, `FRONTEND-AND-DESIGN-SYSTEM.md`, `ROUTES-AND-ENDPOINTS.md`. Inspect `src/pages/AdminLogin.jsx`, `AdminUpload.jsx`, `AdminVideos.jsx`, `src/components/admin/AdminNavigation.jsx`, `AdminShared.jsx`, `src/components/ProtectedRouteWrapper.jsx`, `src/context/AuthContext.jsx`.

### Adding a portfolio category
Read `DATABASE-SCHEMA.md`, `MODELS-AND-RELATIONSHIPS.md`, `ADMIN-FUNCTIONALITY.md`, `FUNCTIONALITY-MAP.md`. Categories live in `src/components/admin/AdminShared.jsx` (`CATEGORIES`) and are stored as `videos[].category` strings in Firestore. `src/data/categories.js` is a comment only — not the source of truth.

### Changing video playback
Read `MEDIA-AND-STORAGE.md`, `FRONTEND-AND-DESIGN-SYSTEM.md`, `ROUTES-AND-ENDPOINTS.md`. Inspect `src/components/SmartVideo.jsx`, `src/pages/WorkDetail.jsx` (inline `VideoPlayer`), `server/functions/uploadPublitio.js`, `uploadVimeo.js`.

---

## Mandatory verification instruction

Documentation is an architectural map, **not** a replacement for source-code verification.

Before changing any feature:
1. Inspect the exact source files involved (paths above).
2. Confirm the documented behaviour still matches the current code.
3. Inspect any relevant tests (none exist — plan manual regression per `REDESIGN-IMPLEMENTATION-GUIDE.md`).
4. If documentation and source code disagree, **source code is authoritative**. Update the documentation if the change affects the documented architecture.

Do not assume: Laravel backend, Tailwind CSS, TypeScript, a testing framework, or that `server/routes/upload.js` is mounted (it is not). Verify everything against the files listed here.
