# Redesign Implementation Guide — VisualForge

**Status:** Read-only audit output. This guide tells future agents what to preserve and where the boundaries are. It does not propose a rewrite; all claims are evidence-based.

---

## 1. What must be preserved (do not break)

| Area | What to preserve | Source |
|---|---|---|
| Authentication | Firebase Auth email/password; `admin` custom claim; `/admin-login` entry; `ProtectedRouteWrapper` protection | `AuthContext.jsx`, `AdminLogin.jsx`, `server/middleware/auth.js` |
| Admin provisioning | Single hardcoded admin UID via `setAdmin.js` (until replaced) | `server/setAdmin.js` |
| Video metadata schema | `videos` collection fields (`title`, `category`, `url`, `platform`, `resourceId`, `status`, `pageVisibility`, `placement`, `featured`, `order`, `displaySettings`, `thumbnail`, …) | `videoSchema.js`, `uploadVideo.js` |
| Video statuses | `active`, `draft`, `archived` | `AdminVideos.jsx:736-745`, `videoSchema.js` |
| Page visibility keys | `home`, `services`, `work`, `about`, `insights`, `contact` | `videoSchema.js:24-31` |
| Platform split | <100 MB → Publitio; >=100 MB → Vimeo | `uploadVideo.js:165` |
| External media URLs | Publitio `url_preview`/`url_thumbnail`; Vimeo `https://vimeo.com/<id>` | `uploadPublitio.js`, `uploadVimeo.js` |
| Public routes | `/`, `/services`, `/work`, `/work/:id`, `/insights`, `/about`, `/contact`, `*` | `src/main.jsx` |
| Admin routes | `/admin-login`, `/admin-upload`, `/admin-videos` | `src/main.jsx` |
| Shareable portfolio URLs | `/work/:id` | `Work.jsx` `ProjectCard` |
| API base env | `VITE_BACKEND_URL` (default `http://localhost:3000`) | `uploadVideo.js:24` |
| Contact email | `mailto:studio@bigday.com` (booking) and `hello@bigday.com` (footer) | `WorkDetail.jsx`, `SiteFooter.jsx` |

---

## 2. Frontend redesign boundaries (safe to change via frontend only)

| Can likely change frontend-only | Source files |
|---|---|
| Page layout, composition, styling | `src/pages/*.jsx`, `src/styles/pages/*.css`, `src/styles/components/*.css`, `src/styles/theme.css` |
| Header/footer/nav design | `src/components/layout/SiteHeader.jsx`, `SiteFooter.jsx` + CSS |
| Reusable cards, grids, sections | `src/components/work/*`, `home/*`, `services/*`, `about/*`, `contact/*`, `insights/*` |
| Animations / motion | `framer-motion` variants in pages/components; `useReducedMotion` |
| Fonts | `index.html` Google Fonts links |
| Images / visual assets | `src/assets/images/`, `src/assets/trusted/`, logos |
| Contact form look (not submission) | `Contact.jsx` (submission is frontend-only already) |
| Newsletter form look (not submission) | `Insights.jsx` |

**Frontend-only changes that still touch data:** any page that reads `getVideos()` must continue to expect the `videos` document shape. If you filter by `status`/`pageVisibility`/`featured`, do it client-side (as today) unless you add backend support.

---

## 3. Pages that depend on backend data

| Page | Backend/data dependency |
|---|---|
| All public pages (`Home`, `Work`, `WorkDetail`, `About`, `Contact`, `Insights`, `Services`) | Firestore `videos` collection via `getVideos()` |
| `WorkDetail` | `videos[].url`, `platform`, `resourceId` for playback |
| `AdminUpload` | Backend `/api/uploadPublitio`, `/api/uploadVimeo`, `/api/getPublitioUsage`, `/api/getVimeoUsage`, `/api/getPublitioDetails/:id`; Firestore writes |
| `AdminVideos` | Firestore reads/writes/deletes; backend delete endpoints |

---

## 4. Components connected to admin functionality

| Component | Admin connection |
|---|---|
| `ProtectedRouteWrapper.jsx` | Guards `/admin-upload`, `/admin-videos` via `isAdmin` |
| `AdminUpload.jsx` | Upload, storage meters, recovery, migration, logout |
| `AdminVideos.jsx` | Library, edit metadata, delete, view source |
| `AdminNavigation.jsx` | Admin sidebar links |
| `AdminLogin.jsx` | Firebase login + admin claim check |
| `AuthContext.jsx` | `user`, `isAdmin`, `logout`, 15-min inactivity logout |

---

## 5. Features that depend on database relationships

| Feature | DB dependency |
|---|---|
| Portfolio grid + category filter | `videos[].category` (client-side filter) |
| Hero/featured selection | Positional (`ordered[0]`, …) — **fragile**, not `featured`-based at query level |
| Page-specific video visibility | `videos[].pageVisibility.<page>` (not enforced by router; read client-side) |
| Placement (section + position) | `videos[].placement` array |
| Status-based filtering (draft/archived hidden) | `videos[].status` (not currently used to filter public pages) |
| Video playback | `videos[].platform` + `videos[].resourceId` / `url` |

---

## 6. Components that depend on storage

| Component | Storage dependency |
|---|---|
| `SmartVideo.jsx` | `project.url` (Publitio preview or Vimeo URL), `project.thumbnail`, `project.platform` |
| `WorkDetail.jsx` `VideoPlayer` | `work.url` (Vimeo iframe `player.vimeo.com/video/<id>` or native `<video src>`) |
| `AdminUpload.jsx` | Publitio/Vimeo upload via backend; thumbnail via client canvas |
| `AdminVideos.jsx` | `vid.url` (open source), cloud delete via backend |
| `useStorageUsage.js` | Backend `/api/getPublitioUsage`, `/api/getVimeoUsage` |

---

## 7. Video functionality that must be preserved

- Upload of mp4/webm/quicktime files (client type filter).
- Platform split: <100 MB Publitio, >=100 MB Vimeo TUS.
- Public playback: Vimeo iframe embed (`background=1&muted=1&loop=1`) and/or native `<video>` for MP4.
- Thumbnails: client-generated 160×90 canvas + Publitio `url_thumbnail`.
- Shareable `/work/:id` URLs with working video.
- Delete: cloud delete + Firestore doc removal.
- Storage usage meters + ghost-purge audit.

---

## 8. API contracts that must not be broken

| Contract | Detail |
|---|---|
| `POST /api/uploadPublitio` | multipart `file`; returns `{id, url_preview, url_thumbnail, url_download, platform}` |
| `POST /api/uploadVimeo` | JSON `{title, size}`; returns `{uploadUrl, vimeoId}`; client then TUS PATCHes to Vimeo |
| `DELETE /api/deletePublitio/:id` | returns `{success:true}` |
| `POST /api/deleteVimeo` | JSON `{resourceId}`; returns `{success:true}` |
| `GET /api/getPublitioUsage[?clean=true]` | returns `{usedMB, fileCount, limitMB, percent}` |
| `GET /api/getVimeoUsage` | returns `{usedGB, totalGB, percent}` |
| `GET /api/getPublitioDetails/:id` | returns Publitio file metadata |
| Firebase `videos` collection shape | fields listed in `DATABASE-SCHEMA.md` |

If the backend is replaced, these contracts (or the frontend code that consumes them) must be preserved.

---

## 9. Authentication behaviour to preserve

- Firebase Auth email/password login at `/admin-login`.
- `admin` custom claim gates admin pages.
- 15-minute inactivity auto-logout (optional to keep, but current behaviour).
- `ProtectedRouteWrapper` redirect to `/admin-login` when not admin.
- Admin provisioning via `setAdmin.js` (hardcoded UID) until a proper UI exists.

---

## 10. Database changes requiring careful migration planning

| Change | Risk | Mitigation |
|---|---|---|
| Renaming/removing `videos` fields | Breaks `getVideos()` consumers and admin editor | Use `migrateVideos.js` pattern; backfill defaults |
| Adding new collections | No backend API for them; frontend writes direct to Firestore | Decide client-write vs backend-API model first |
| Changing `status` enum values | Breaks `AdminVideos` status select and any future filtering | Keep `active`/`draft`/`archived` or migrate |
| Removing `platform`/`resourceId` | Breaks video playback and delete | Preserve or migrate media references |
| Enforcing `status`/`pageVisibility` filtering publicly | Currently positional selection; changing may hide content | Coordinate with frontend hero/featured logic |

---

## 11. Regression-testing requirements after a redesign

Because no automated tests exist, regression must be manual:

1. Public site: load `/`, `/work`, `/work/:id`, `/services`, `/about`, `/contact`, `/insights`, and a bogus URL (404). Confirm videos load and play.
2. Portfolio: category filter returns only matching items; shareable `/work/:id` URLs work after refresh (SPA fallback).
3. Admin: log in, access `/admin-upload` and `/admin-videos`; confirm redirect to login when logged out.
4. Upload: upload a small video (<100 MB) and a large video (>=100 MB); confirm it appears in library and plays publicly.
5. Edit: change title/category/status/visibility; confirm reflected publicly.
6. Delete: remove a video; confirm it disappears from library and public pages; external asset deleted.
7. Storage meters: confirm Publitio/Vimeo usage displays.
8. Contact form: confirm submission behaviour (currently frontend-only; decide whether to keep or wire to backend).
