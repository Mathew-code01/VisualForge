# Functionality Map — VisualForge

**Status:** Read-only audit. Every mapping is grounded in source code. `VERIFIED` = confirmed in source; `UNVERIFIED` = not confirmed.

---

## 1. User-facing (public) functionality

| Feature | Route | Source file(s) | Backend/data dependency | Status |
|---|---|---|---|---|
| Homepage | `/` | `src/pages/Home.jsx` | `getVideos()` → Firestore `videos` | VERIFIED |
| Services page | `/services` | `src/pages/Services.jsx` | `getVideos()` → Firestore | VERIFIED |
| Work / portfolio index | `/work` | `src/pages/Work.jsx` | `getVideos()` → Firestore | VERIFIED |
| Category filter on portfolio | `/work` | `Work.jsx:157-167` | Client-side filter on `videos[].category` | VERIFIED |
| Individual project page | `/work/:id` | `src/pages/WorkDetail.jsx` | `getVideos()` → Firestore | VERIFIED |
| Video playback (public) | `/work/:id`, page sections | `SmartVideo.jsx`, `WorkDetail.jsx` `VideoPlayer` | Vimeo embed / Publitio / MP4 URLs from Firestore | VERIFIED |
| Shareable portfolio links | `/work/:id` | `Work.jsx` `ProjectCard` links | None | VERIFIED |
| Prev/Next project navigation | `/work/:id` | `WorkDetail.jsx` | Firestore list position | VERIFIED |
| Booking CTA (mailto) | `/work/:id`, multiple pages | `WorkDetail.jsx:183-189`, `226-232` | `mailto:studio@bigday.com` | VERIFIED |
| About page | `/about` | `src/pages/About.jsx` | `getVideos()` → Firestore | VERIFIED |
| Contact page | `/contact` | `src/pages/Contact.jsx` | `getVideos()` → Firestore | VERIFIED |
| Contact form | `/contact` | `Contact.jsx:209-212` | **None** — `handleSubmit` sets `submitted=true` only; no backend endpoint | VERIFIED (frontend-only) |
| Insights / blog | `/insights` | `src/pages/Insights.jsx` | `getVideos()` → Firestore; articles hardcoded in component | VERIFIED |
| Insights article links | `/insights/:id` | `Insights.jsx:251,311,363` | **No route exists** → falls to `NotFound` | VERIFIED (gap) |
| Newsletter subscription | `/insights` | `Insights.jsx:458-474` | **None** — `handleSubscribe` sets `subscribed=true` only | VERIFIED (frontend-only) |
| 404 page | `*` | `src/pages/NotFound.jsx` | None | VERIFIED |
| Responsive header / nav | All public | `SiteHeader.jsx` | None | VERIFIED |
| Footer | All public | `SiteFooter.jsx` | None | VERIFIED |

---

## 2. Admin functionality

| Feature | Route | Source file(s) | Backend handler | Database model | Status |
|---|---|---|---|---|---|
| Admin login | `/admin-login` | `AdminLogin.jsx` | Firebase Auth (`signInWithEmailAndPassword`) | Firebase Auth user | Implemented |
| Admin route protection | `/admin-upload`, `/admin-videos` | `ProtectedRouteWrapper.jsx` | None (client `isAdmin` claim) | Firebase Auth custom claim `admin` | Implemented |
| 15-min inactivity auto-logout | Admin pages | `AuthContext.jsx` | None | None | Implemented |
| Media upload | `/admin-upload` | `AdminUpload.jsx` | `POST /api/uploadPublitio`, `POST /api/uploadVimeo` | `videos` (Firestore) | Implemented |
| Drag-drop / file input | `/admin-upload` | `AdminUpload.jsx` | Client-side only (validation) | None | Implemented |
| Thumbnail + metadata extraction | `/admin-upload` | `processVideo.js` | Client-side only | None | Implemented |
| Video library list | `/admin-videos` | `AdminVideos.jsx` | `getVideos()` → Firestore | `videos` | Implemented |
| Search library | `/admin-videos` | `AdminVideos.jsx` | Client-side filter | `videos` | Implemented |
| Category filter | `/admin-videos` | `AdminVideos.jsx` | Client-side filter | `videos.category` | Implemented |
| Edit video metadata | `/admin-videos` | `AdminVideos.jsx` modal | `updateVideoMetadata` → `updateDoc` | `videos` | Implemented |
| Edit description | `/admin-videos` | `AdminVideos.jsx` | `updateVideoDescription` → `updateDoc` | `videos.description` | Implemented |
| Delete video | `/admin-videos` | `AdminVideos.jsx` | `DELETE /api/deletePublitio/:id` or `POST /api/deleteVimeo` + `deleteDoc` | `videos` + external asset | Implemented |
| Open source asset | `/admin-videos` | `AdminVideos.jsx` | None (opens `vid.url`) | `videos.url` | Implemented |
| Status (active/draft/archived) | `/admin-videos` | `AdminVideos.jsx` | `updateVideoMetadata` | `videos.status` | Implemented |
| Featured / order / priority | `/admin-videos` | `AdminVideos.jsx` | `updateVideoMetadata` | `videos.featured`, `order`, `displaySettings.priority` | Implemented |
| Page visibility | `/admin-videos` | `AdminVideos.jsx` | `updateVideoMetadata` | `videos.pageVisibility` | Implemented |
| Placement (section + position) | `/admin-upload`, `/admin-videos` | `AdminUpload.jsx`, `AdminVideos.jsx` | `updateVideoMetadata` | `videos.placement`, `videos.section` | Implemented |
| Storage usage meters | `/admin-upload` | `AdminUpload.jsx` | `GET /api/getPublitioUsage`, `GET /api/getVimeoUsage` | None (external APIs) | Implemented |
| Deep audit / ghost purge | `/admin-upload` | `AdminUpload.jsx` (`refetch(true)`) | `GET /api/getPublitioUsage?clean=true`, `GET /api/getVimeoUsage` | `videos` (orphan detection) | Implemented |
| Asset recovery (relink Publitio ID) | `/admin-upload` | `AdminUpload.jsx` | `GET /api/getPublitioDetails/:id` + `addDoc` | `videos` | Implemented |
| DB migration (backfill defaults) | `/admin-upload` | `AdminUpload.jsx` (`migrateVideos`) | Direct Firestore `updateDoc` | `videos` | Implemented |
| Logout | `/admin-upload` | `AdminUpload.jsx` | `signOut(auth)` | None | Implemented |
| Admin user management | — | — | `server/setAdmin.js` (hardcoded UID) | Firebase Auth custom claim | One-time script only |
| Settings / config page | — | — | — | — | NOT APPLICABLE |
| Image upload | — | — | — | — | NOT APPLICABLE |

---

## 3. Feature-to-source quick reference

| If you need to change… | Inspect these source files first |
|---|---|
| Public pages / layout | `src/main.jsx`, `src/layouts/MainLayout.jsx`, `src/pages/*.jsx`, `src/components/layout/SiteHeader.jsx`, `SiteFooter.jsx` |
| Styling / design tokens | `src/styles/theme.css`, `layout.css`, `globals.css`, `src/styles/components/*.css`, `src/styles/pages/*.css` |
| Portfolio data / categories | `src/firebase/uploadVideo.js` (`getVideos`), `src/components/admin/AdminShared.jsx` (`CATEGORIES`) |
| Video upload flow | `src/pages/AdminUpload.jsx`, `src/firebase/uploadVideo.js`, `src/utils/processVideo.js`, `server/functions/uploadPublitio.js`, `uploadVimeo.js`, `server/index.js` |
| Video library / edit / delete | `src/pages/AdminVideos.jsx`, `src/firebase/deleteVideo.js`, `src/firebase/uploadVideo.js` (`updateVideoMetadata`) |
| Auth / admin protection | `src/context/AuthContext.jsx`, `src/pages/AdminLogin.jsx`, `src/components/ProtectedRouteWrapper.jsx`, `server/middleware/auth.js` |
| Storage usage / audit | `src/firebase/useStorageUsage.js`, `server/functions/getPublitioUsage.js`, `getVimeoUsage.js` |
| Routing | `src/main.jsx` |
| Public video playback | `src/components/SmartVideo.jsx`, `src/pages/WorkDetail.jsx` |
