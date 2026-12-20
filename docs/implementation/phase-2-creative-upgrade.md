# VisualForge — Phase 2 Creative Experience Upgrade

- **Branch:** `feat/visualforge-complete-rebuild` (base `ae42588`; `main` untouched at `12c5bf88cd31c9952f141a9615e526df9aa11e09`)
- **Brand direction:** Luminous obsidian black (`#04060b` / `#090e1a` / `#11192c`), crisp white editorial sections (`#ffffff` / `#f5f7fb`), electric blue accents (`#2563eb` / `#3b82f6` / `#60a5fa`), and **Poppins** (400/500/600/700/800) primary typography.

## 1. Visual Identity & Typography

- Replaced Lora/Inter font loading in `index.html` with `Poppins:wght@400;500;600;700;800` and updated `theme-color` to `#04060b`.
- Rebuilt semantic tokens in `src/styles/theme.css` with high-contrast obsidian dark surfaces, clean light editorial alternation, and controlled electric-blue illumination.

## 2. 3D & Cinematic Motion Experiences

1. **`SpatialShowcase` (`src/components/motion/SpatialShowcase.jsx`)** — Interactive 3D perspective film deck (`rotateY`, `translateZ`, depth scale, click & keyboard navigation, reduced-motion fallback). Used on both the Homepage and Work archive.
2. **`AmbientDepthCanvas` (`src/components/motion/AmbientDepthCanvas.jsx`)** — Lightweight Canvas2D 3D-projected atmospheric blue depth field with pointer parallax (respects `prefers-reduced-motion`, cleans up `requestAnimationFrame` and listeners).
3. **`SitePreloader` (`src/components/motion/SitePreloader.jsx`)** — Once-per-session branded Big Day entrance reveal using pure CSS keyframes (`0.68s` total fade-out, `pointer-events: none`, skips under reduced motion) so first paint never stalls on JS animation frames.
4. Existing scroll-linked `CinematicFrame`, `FilmStrip`, `PerspectiveStage`, and `ScrollProgress` restyled to match the luminous obsidian & electric-blue system.

## 3. Existing 11 Firestore Videos — Root Cause & Playback Verification

Read-only diagnostic against Firestore project `visualforge-metadata` (`videos` collection) confirmed:

- **Total documents discovered:** `11`
- **Publicly eligible after fix:** `11`
- **Live Publitio MP4 playback HEAD check:** `11 / 11` returned HTTP `200` (`content-type: video/mp4`)
- **Root cause:** All 11 active Publitio documents had `pageVisibility: { home: false, about: false, services: false, insights: false, work: false }` from the previous upload default. Strict per-page filtering hid `0 / 11` videos.
- **Fix:**
  - `src/firebase/publicVideos.js`: When a document has `status: "active"` and **all** `pageVisibility` flags are `false` (or missing), it remains eligible on `home` and `work`; once any flag is explicitly `true`, strict per-page filtering applies. Draft/archived records remain hidden.
  - `src/firebase/videoSchema.js`: Default `pageVisibility` for new uploads updated to `home: true, work: true`.
  - `src/pages/Work.jsx`: `PAGE_SIZE = 12` so all 11 videos render immediately.

Verified document IDs & titles:

- `7pn35J6vmSAZ5fmC2KfV` — Collab video
- `Dm3T91z6IfPnL4d2uuZw` — GALA MUSIC 23_09
- `H2bKHziw0IsxDP9Trn1o` — GALA MUSIC 05_11
- `NT2uyQImh5J5rRA4vaPo` — AFLLUXE VIDEO AD
- `Qf49wYDSlCHTSqb9TnGu` — Rova Video 1
- `Uuh9T5Ktixgy0brP9yJX` — GALA PUMP2
- `ccf1sqr7Vj9O0XW02U4r` — Peacock Splash
- `i52nz8WpMFEN17LhZClB` — Collab video
- `oN8Ho3WEAWXwIhZpMMW8` — GALA MUSIC 07_10
- `rEnGcqA4oRiEEvGs9SJ0` — Jugowsburg Sugar
- `uS3PwcAQWm4MsqYpkxBC` — Peacock Splash 2

## 4. Admin-Controlled Website Media Placements

- Backend endpoints in `server/functions/mediaPlacements.js` mounted in `server/index.js`:
  - `GET /api/media-placements` (public)
  - `PUT /api/admin/media-placements` (protected by `authMiddleware`, validated server-side)
- Stored in Firestore `siteContent/mediaPlacements` with slots: `homeHero`, `homeShowcase` (up to 8 ordered IDs), `homeSecondary`, `servicesHero`, `aboutFeature`, `contactFeature`.
- Admin UI at `/admin-media` (`src/pages/AdminMedia.jsx`) lets non-technical admins select, preview, toggle, reorder featured work, and remove section assignments without deleting original videos.
- `src/components/admin/AdminNavigation.jsx` and `src/pages/AdminDashboard.jsx` updated with clear, non-technical labels (`Overview`, `Website Videos`, `Upload Videos`, `Manage Videos`, `Edit Website Copy`, `View Enquiries`, `View Live Site`).
- Public consumption via `src/hooks/useMediaPlacements.js` (`resolvePlacedVideo`, `resolveShowcaseVideos`) integrated into `Home.jsx` and `About.jsx`.

## 5. Verification

- `npm run lint`: 0 errors (7 pre-existing unused-directive warnings in legacy unused `src/components/about/*` and `src/components/insights/*` files).
- `npm run test`: 18/18 passing (includes `tests/publicVideos.test.js` and `tests/mediaPlacements.test.js`).
- `node --test server/test-api.js`: 1/1 passing (all 9 protected endpoints return `401` unauthenticated; media placements lifecycle verified).
- `npm run build`: succeeded (`✓ built in 17.18s`).
- Headless Chrome desktop screenshots captured & inspected in `docs/implementation/screenshots/phase2/`:
  - `home-desktop.png` (`563,666` bytes) — full-bleed obsidian hero, atmospheric glow, Poppins 800 display headline.
  - `services-desktop.png` (`98,005` bytes) — obsidian-to-light alternating service rows.
  - `work-desktop.png` (`78,159` bytes) — obsidian hero + light archive section.
  - `about-desktop.png` (`84,182` bytes) — crisp light editorial hero + obsidian evolution band.
  - `contact-desktop.png` (`77,436` bytes) — obsidian hero + structured scope/brief form.
  - `admin-login-desktop.png` (`87,556` bytes) — split obsidian-navy restricted admin portal.

## 6. Remaining External Configuration & Known Limitations

- Deploy `firestore.rules` to Firebase project `visualforge-metadata` before launch.
- Optional email notifications: configure `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL` in backend environment if email alerts are desired in addition to Firestore `enquiries` persistence.
- Headless Chrome on Windows enforces a ~500px minimum desktop window width, so true 390px mobile visual verification requires device emulation / real device check.
- Dynamic per-project Open Graph metadata for social scrapers on `/work/:id` requires edge/SSR prerendering in production hosting.
