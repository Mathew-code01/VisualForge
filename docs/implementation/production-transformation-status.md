# VisualForge — Production Transformation Status

Branch: `feat/visualforge-complete-rebuild`

## What Was Built

### 1. Unified Editorial Design System
- Rebuilt `src/styles/theme.css` and `src/styles/layout.css` around warm paper (`#f3f1ec`), cinema ink (`#111210`), and controlled cobalt blue (`#2f5be8` / `#8ba5ff`).
- Standardized typography (`Lora` display + `Inter` sans + monospace metadata), spacing scale, fluid gutters, architectural radii, focus rings, skeletons, and `prefers-reduced-motion` handling.
- Removed generic SaaS gradients, excessive glassmorphism, and inconsistent hardcoded styles across all active routes.

### 2. Cinematic Motion System
- Added `src/components/motion/ScrollProgress.jsx` (scroll-linked top progress rail).
- Added `src/components/motion/PerspectiveStage.jsx` (pointer-reactive 3D perspective stage for hero and spotlight media, disabled on touch and reduced motion).
- Added `src/components/motion/CinematicFrame.jsx` (scroll-linked scale/parallax transition frame).
- Added `src/components/motion/FilmStrip.jsx` (horizontal scroll-driven editorial film-strip reel, touch-scrollable on mobile).
- Wrapped app layout in Framer Motion `<MotionConfig reducedMotion="user">`.

### 3. Complete Public Website
- **Homepage (`/`)**: Editorial hero with perspective video stage, featured film selection with scroll transition, horizontal motion reel, services overview, process strip, closing CTA. Pulls live CMS copy and Firestore `videos`.
- **Work Archive (`/work`)**: Editorial hero (fixed 390px wrapping), featured spotlight, dynamic category filtering, search (title/client/category/tag), sorting (newest/oldest/featured/title), incremental pagination, URL category sync, loading/error/empty states.
- **Project Detail (`/work/:id`)**: Theater player supporting Publitio/native MP4 and Vimeo embeds, optional technical specs, tags, native Web Share API + clipboard + selectable URL fallback, related films (same category prioritized), previous/next navigation, VideoObject JSON-LD.
- **Services (`/services`)**: Structured editing/post-production disciplines with direct links to filtered `/work?category=...` and prefilled `/contact?service=...`.
- **About (`/about`)**: Design-led creative evolution (Graphic design → UX design → Video editing), featured published film, core principles.
- **Insights (`/insights`)**: Displays real Firestore films opted into Insights visibility; explicitly notes that no separate written article CMS collection exists yet.
- **Contact (`/contact`)**: Accessible project-scope selector, validated brief form, honeypot spam field, real API submission (`POST /api/contact`), honest fallback `mailto:` draft only when backend persistence/delivery is unavailable.
- **NotFound (`*`)**: Cohesive editorial 404 route.

### 4. Admin Workspace & Content CMS
- Protected by Firebase Auth custom `admin` claims (`ProtectedRouteWrapper`) and separate admin sidebar (`AdminNavigation`).
- **Overview (`/admin`)**: Real Firestore video metrics, category counts, recent films, and recent enquiries.
- **Upload Media (`/admin-upload`)**: Existing Publitio (<100 MB) and Vimeo TUS (>=100 MB) upload pipeline with authenticated backend headers.
- **Video Library (`/admin-videos`)**: Overview stats, search, category & status filtering, Vimeo/MP4 modal preview, full metadata editing (including client & year), cloud + Firestore deletion.
- **Site Content CMS (`/admin-content`)**: Edit homepage hero/story copy, services list, about page copy, contact emails, and SEO defaults persisted via `PUT /api/admin/content`.
- **Enquiries Inbox (`/admin-enquiries`)**: View submitted briefs, filter by status, update status (`new` / `in_progress` / `completed` / `archived`), add internal notes, delete archived enquiries.

### 5. Backend API & Security Hardening
- Refactored `server/index.js` into testable `createApp()` with request logging, centralized error handling (including Multer limit/type errors), and `GET /api/health`.
- Enforced `checkAdmin` Firebase ID token + `admin: true` claim middleware on **all** media upload, delete, details, usage, enquiry management, and CMS write endpoints.
- Removed dead unmounted `server/routes/upload.js`.
- Added strict server-side input validation and file-type/size limits on Publitio and Vimeo handlers.
- Added Firestore-backed `enquiries` persistence (`server/functions/contact.js`, `server/functions/enquiries.js`) with optional Resend email delivery.
- Added Firestore-backed `siteContent/main` CMS endpoints (`server/functions/content.js`).
- Added least-privilege `firestore.rules` in repo root for reference and deployment.
- Added `public/robots.txt`, `public/sitemap.xml`, and updated `public/manifest.json` + `index.html`.

### 6. Automated Verification
- `npm run test` — runs `tests/publicVideos.test.js`, `tests/mediaUtils.test.js`, `tests/contactAndContent.test.js`.
- `node --test server/test-api.js` — verifies Express route auth (401 on all 8 protected endpoints), health check, contact persistence, enquiry status update, and CMS read/write lifecycle.
- `npm run lint` — ESLint checks.
- `npm run build` — Vite production bundle with lazy route chunks.

## Remaining External Configuration Required
1. **Deploy `firestore.rules`**: Apply the repo's `firestore.rules` file to the Firebase project (`firebase deploy --only firestore:rules` or paste in Firebase Console).
2. **Backend environment variables** (Render/host): ensure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET`, and `VIMEO_ACCESS_TOKEN` are set.
3. **Optional email notifications for enquiries**: set `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL` on the backend host to enable outbound email notifications alongside Firestore persistence.
4. **Live Firestore & media playback smoke check**: verify real video playback (Publitio & Vimeo) against live published records in a browser session.
5. **Social link previews for `/work/:id`**: Vite SPA updates `<meta>` tags client-side; crawlers that do not execute JavaScript will receive `index.html` defaults unless a server-side OG prerender/edge worker is added.
