# Repository Structure — VisualForge

**Status:** Read-only audit. Structure verified from the working tree at `C:\Users\MATTHEW\Desktop\larryk` (branch `main`, clean working tree).

---

## 1. Architecture determination

**This is a hybrid application, NOT a Laravel application.**

Evidence:
- Root contains `package.json`, `vite.config.js`, `index.html`, `src/`, `public/`, `server/` — a Vite+React frontend plus a separate Node.js/Express backend.
- Absent: `composer.json`, `artisan`, `app/`, `bootstrap/`, `config/`, `database/`, `routes/` (root-level), `storage/`, `public/index.php` — none of the Laravel markers exist.
- `package.json` name is `larryk`, which explains the folder name but not the framework.
- Vite proxies `/api` to `http://localhost:3000` where the Express backend runs.
- Backend is deployed to Render (`VITE_BACKEND_URL=https://visualforge-backend.onrender.com`).

---

## 2. Top-level directory tree

```
larryk/                         # Project root (branch: main)
├── .env                        # Frontend env (VITE_FIREBASE_*, VITE_BACKEND_URL) — gitignored, contains secret values
├── .gitattributes
├── .gitignore                  # Blocks node_modules, dist, .env, server/.env, *.json (except package files), serviceAccount.json
├── .nvmrc                      # Node version hint (content: "2" — ambiguous)
├── cors.json                   # Firebase Storage CORS rule (origin *, GET only, maxAge 3600)
├── eslint.config.js            # ESLint flat config; frontend + server/**/*.js overrides
├── folder-structure.txt        # Static snapshot of expected structure (may not reflect current state)
├── index.html                  # App entry; hardcodes Firebase client config + initializes Firebase globally (window.db, window.storage, window.firebaseAuth, ...)
├── package.json                # Frontend manifest (React, Vite, Firebase, Framer Motion, React Router, …)
├── package-lock.json
├── README.md                   # Vite default template README (not project-specific)
├── vite.config.js              # Vite config; React plugin + /api proxy to localhost:3000
├── dist/                       # Vite production build output (assets, index.html, _redirects)
├── node_modules/
├── public/                     # Static assets served at root
│   ├── favicon.ico, favicon-16x16.png, favicon-32x32.png
│   ├── android-chrome-192x192.png, android-chrome-512x512.png
│   ├── apple-touch-icon.png, site.webmanifest, manifest.json
│   ├── og-image.png, og-image1.png
│   ├── vite.svg
│   └── _redirects              # SPA fallback: /* /index.html 200
├── server/                     # Backend (Express, port 3000)
│   ├── .env                    # Backend env — gitignored, CONTAINS SECRET VALUES (Vimeo token, Publitio keys, Firebase private key)
│   ├── firebaseAdmin.js        # Firebase Admin SDK init (Firestore db export)
│   ├── firebaseAdmin.js        # (duplicate reference in listing; single file)
│   ├── index.js                # Express app entry; mounts /api/* media routes
│   ├── package.json            # Backend manifest (Express, multer, firebase-admin, axios, node-fetch, …)
│   ├── package-lock.json
│   ├── serviceAccount.json     # Firebase Admin service account — gitignored
│   ├── setAdmin.js             # Sets admin claim on hardcoded UID (one-time admin setup)
│   ├── test-audit.js           # Local test harness for Publitio/Vimeo usage handlers
│   ├── test-firebase.js        # Local Firebase Admin connection test
│   ├── middleware/
│   │   └── auth.js             # checkAdmin middleware: verifies Firebase ID token + admin claim
│   ├── routes/
│   │   └── upload.js           # Express router with checkAdmin-protected uploadPublitio (NOT mounted in index.js)
│   ├── functions/
│   │   ├── uploadPublitio.js   # Publitio upload (sha1 signature, temp file stream)
│   │   ├── deletePublitio.js   # Publitio delete
│   │   ├── getPublitioUsage.js # Publitio usage + optional ghost purge (?clean=true)
│   │   ├── uploadVimeo.js      # Vimeo TUS session creation
│   │   ├── deleteVimeo.js      # Vimeo delete
│   │   └── getVimeoUsage.js    # Vimeo usage + incomplete-upload purge
│   └── uploads/                # Multer temp upload destination (was empty at audit time)
└── src/                        # Frontend source (React)
    ├── main.jsx                # App bootstrap: AuthProvider, createBrowserRouter, RouterProvider
    ├── App.jsx                 # DEAD: entirely commented-out legacy router
    ├── index.css
    ├── App.css
    ├── assets/
    │   ├── BIG DAY LOGO-01..04.png
    │   ├── react.svg
    │   ├── icons/
    │   ├── images/             # bg images, work thumbnails, video-placeholder, trusted logos, …
    │   ├── trusted/            # client trust logos (AFLLUXE, Colored black, ExPet hub, Newkroo, Zibora, Zidex)
    │   └── videos/             # bg1.mp4
    ├── components/
    │   ├── AboutPreview.jsx, Button.jsx, ContactForm.jsx, CoreValues.jsx, FilterMenu.jsx,
    │   │   Footer.jsx (dead import? see MainLayout uses SiteFooter), Header.jsx (dead import?),
    │   │   Hero.jsx, Loader.jsx, ParticleBackground.jsx, ProtectedRoute.jsx,
    │   │   ProtectedRouteWrapper.jsx, ScrollToTop.jsx, SectionLoader.jsx, SmartVideo.jsx,
    │   │   TrustedBy.jsx, VideoPlayer.jsx, WorkCard.jsx, WorkGrid.jsx, WorkPreview.jsx
    │   ├── about/*             # AboutBelief, AboutCTA, AboutHero, AboutStudio, AboutThinking
    │   ├── admin/              # AdminNavigation.jsx, AdminShared.jsx
    │   ├── contact/*           # ContactFinalCTA, ContactForm, ContactHero, ContactOptions, ContactPhilosophy, ContactServices
    │   ├── home/*              # ClaritySection, CraftSection, FeaturedWork, HomeCTA, HomeHero, ServicesOverview, TrustedBy
    │   ├── insights/*          # InsightCategories, insightCTA, InsightsFeatured, InsightsGrid, InsightsHero
    │   ├── layout/             # MobileMenu.jsx, PageTransition.jsx, SiteFooter.jsx, SiteHeader.jsx
    │   ├── services/*          # ServiceCapabilities, ServiceCard, ServiceCTA, ServicesConnection, ServicesGrid, ServicesHero, WhatWeCanBuild
    │   └── work/*              # CaseStudyPreview, CollaborationSection, FeaturedProject, FinalCTASection, HowWeThink, ProjectArchive, ProjectMeta, WorkFilters, WorkHero
    ├── context/
    │   ├── AuthContext.jsx     # Firebase auth state, isAdmin claim, 15-min inactivity logout
    │   ├── ThemeContext.jsx
    │   └── useAuth.js
    ├── data/
    │   ├── categories.js       # comment only (no export); real categories in AdminShared.jsx
    │   ├── navigation.js       # EMPTY (0 bytes)
    │   ├── works.js            # HARDCODED fallback portfolio (10 YouTube-based items, duplicated pairs)
    │   ├── services.js         # EMPTY
    │   ├── capabilities.js     # EMPTY
    │   ├── process.js          # EMPTY
    │   ├── projects.js         # EMPTY
    │   ├── testimonials.js     # EMPTY
    │   └── socials.js          # EMPTY
    ├── firebase/
    │   ├── config.js           # Firebase client init (auth, firestore, storage); exports db/auth/storage
    │   ├── uploadVideo.js      # CORE: upload to Publitio/Vimeo + Firestore metadata, getVideos, deleteVideo, updateMetadata, recovery, saveMetadataOnly
    │   ├── deleteVideo.js      # Cloud delete + Firestore delete
    │   ├── getVideos.js        # Firestore videos query (orderBy createdAt desc)
    │   ├── useStorageUsage.js  # Hook: Publitio/Vimeo usage via backend
    │   ├── migrateVideos.js    # Backfill schema fields on existing Firestore docs
    │   └── videoSchema.js      # DEFAULT_VIDEO_CONTROL schema shape
    ├── hooks/
    │   ├── useImagePreloader.js, useIntersection.js, useInView.js, useParallax.js,
    │   ├── useScrollToTop.js, useTheme.js
    ├── layouts/
    │   └── MainLayout.jsx      # Layout wrapper: Loader, SiteHeader, Outlet, SiteFooter
    ├── pages/
    │   ├── About.jsx, Contact.jsx, Home.jsx, Insights.jsx, NotFound.jsx,
    │   ├── Services.jsx, ServiceDetail.jsx (EMPTY), Work.jsx, WorkDetail.jsx
    │   ├── AdminLogin.jsx, AdminUpload.jsx, AdminVideos.jsx
    ├── styles/
    │   ├── globals.css, layout.css, theme.css
    │   ├── components/*.css    # per-component CSS
    │   └── pages/*.css         # per-page CSS
    └── utils/
        ├── AdminShared.js      # DUPLICATE of components/admin/AdminShared.jsx constants
        ├── analytics.js
        ├── formatDate.js
        └── processVideo.js     # extractMetadata, generateThumbnail (client-side)
```

---

## 3. Important files and responsibilities

| File | Responsibility |
|---|---|
| `index.html` | App entry; loads Google Fonts; hardcodes Firebase client config; initializes Firebase and exposes `window.db`, `window.storage`, `window.firebaseAuth`, `window.firebaseSignIn`, `window.firebaseOnAuthStateChanged` globally |
| `src/main.jsx` | Bootstraps `AuthProvider` + `createBrowserRouter`; defines ALL frontend routes |
| `src/App.jsx` | Dead file — entirely commented-out legacy router (historical reference only) |
| `src/firebase/config.js` | Firebase client SDK initialisation; exports `auth`, `db` (Firestore), `storage` |
| `src/firebase/uploadVideo.js` | Core media/upload module: Publitio (<100MB) or Vimeo (>=100MB) upload, Firestore metadata CRUD, thumbnail generation, recovery, migration |
| `src/firebase/deleteVideo.js` | Cloud (Publitio/Vimeo) + Firestore deletion |
| `src/firebase/getVideos.js` | Firestore `videos` list query |
| `src/firebase/useStorageUsage.js` | Hook consuming backend Publitio/Vimeo usage endpoints |
| `src/firebase/migrateVideos.js` | Backfill default schema fields on existing Firestore docs |
| `src/firebase/videoSchema.js` | `DEFAULT_VIDEO_CONTROL` shape (placement, section, status, featured, order, displaySettings, pageVisibility) |
| `src/context/AuthContext.jsx` | Firebase auth state; `isAdmin` from ID token claims; 15-min inactivity auto-logout |
| `src/context/ProtectedRouteWrapper.jsx` | Route guard: loading → pulse, not admin → redirect `/admin-login`, else render children |
| `src/layouts/MainLayout.jsx` | Shell: Loader, SiteHeader, `<Outlet />`, SiteFooter |
| `src/components/layout/SiteHeader.jsx` | Public header: logo, services mega-menu, nav links (Work/About/Insights), contact CTA, mobile drawer, dynamic theme probe |
| `src/components/layout/SiteFooter.jsx` | Footer: brand, company links, capability links, email, developer WhatsApp link, socials, back-to-top |
| `src/components/admin/AdminNavigation.jsx` | Admin sidebar: Overview (/admin-upload), Upload Media (/admin-upload), Video Library (/admin-videos) |
| `src/components/admin/AdminShared.jsx` | Shared admin constants: `CATEGORIES`, `WEBSITE_SECTIONS`, `getSectionPositions`, `formatDuration`, `formatBytes`, UI primitives (Badge, Modal, EmptyState, LoadingState, SectionHeader, StorageMeter) |
| `src/components/SmartVideo.jsx` | Adaptive video preview: Vimeo iframe (`background=1&muted=1&loop=1`) or native `<video>`; IntersectionObserver lazy render + play/pause |
| `src/pages/Home.jsx`, `Work.jsx`, `WorkDetail.jsx`, `About.jsx`, `Contact.jsx`, `Insights.jsx`, `Services.jsx`, `NotFound.jsx` | Public pages |
| `src/pages/AdminLogin.jsx`, `AdminUpload.jsx`, `AdminVideos.jsx` | Admin pages |
| `server/index.js` | Express backend entry: mounts all `/api/*` media routes (Publitio/Vimeo upload/delete/details/usage) |
| `server/middleware/auth.js` | `checkAdmin`: verifies Firebase ID token, requires `admin === true` claim |
| `server/routes/upload.js` | Express router with `checkAdmin`-protected `/uploadPublitio` — DEFINED BUT NOT MOUNTED in index.js |
| `server/functions/uploadPublitio.js` | Publitio upload handler (sha1 signature, streams temp file, deletes temp after) |
| `server/functions/uploadVimeo.js` | Vimeo TUS upload-session creation |
| `server/functions/deletePublitio.js` / `deleteVimeo.js` | Cloud deletion handlers |
| `server/functions/getPublitioUsage.js` / `getVimeoUsage.js` | Storage usage + optional ghost-file purge |
| `server/setAdmin.js` | One-time script: sets `admin: true` custom claim on hardcoded UID |
| `.gitignore` | Excludes node_modules, dist, build outputs, `.env`, `server/.env`, `*.json` (except package files), `serviceAccount.json`, editor/OS files |

---

## 4. Empty / placeholder / dead files (evidence of incomplete migration)

| File | Observation |
|---|---|
| `src/App.jsx` | Entirely commented-out legacy `<Routes>` router; references removed `/portfolio` route |
| `src/data/navigation.js` | Empty (0 bytes) |
| `src/data/services.js`, `capabilities.js`, `process.js`, `projects.js`, `testimonials.js`, `socials.js` | Empty (0 bytes) |
| `src/pages/ServiceDetail.jsx` | Empty (0 bytes) — imported in `main.jsx`? No — not in router; declared as route? No. Dead/empty |
| `src/data/categories.js` | Comment only, no export; real categories live in `AdminShared.jsx` |
| `src/components/Header.jsx`, `Footer.jsx` (top-level) | Exist but `MainLayout` uses `SiteHeader`/`SiteFooter` from `layout/` instead — possible duplicates |
| `src/utils/AdminShared.js` | Duplicate of `components/admin/AdminShared.jsx` constants (WEBSITE_SECTIONS, CATEGORIES, getSectionPositions, DEFAULT_VIDEO_META) |

---

## 5. Build artifacts

- `dist/` — Vite production build output (`assets/`, `index.html`, `vite.svg`, `_redirects`). Present in working tree; gitignored.
- `_redirects` — `/* /index.html 200` SPA fallback (for static hosting of the build).
