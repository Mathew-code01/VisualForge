# Admin Functionality — VisualForge

**Status:** Read-only audit. Every entry is backed by source-file evidence. No admin functionality was exercised against the live system.

---

## 1. Admin entry and navigation

| Item | Source |
|---|---|
| Login page | `/admin-login` → `src/pages/AdminLogin.jsx` |
| Protected admin pages | `/admin-upload`, `/admin-videos` (wrapped in `ProtectedRouteWrapper`) |
| Admin navigation component | `src/components/admin/AdminNavigation.jsx` |
| Nav items | Overview (`/admin-upload`), Upload Media (`/admin-upload`), Video Library (`/admin-videos`) |
| Shared admin constants/UI | `src/components/admin/AdminShared.jsx` (`CATEGORIES`, `WEBSITE_SECTIONS`, `SectionHeader`, `Badge`, `Modal`, `EmptyState`, `LoadingState`, `StorageMeter`) |
| Duplicate constants | `src/utils/AdminShared.js` (unused/dead duplicate) |

Note: there is no dedicated dashboard/overview page; "Overview" in the nav points to `/admin-upload`.

---

## 2. Admin functionality matrix

| Admin feature | Page/component | Backend handler | Database model | Status |
|---|---|---|---|---|
| Admin login (email/password) | `src/pages/AdminLogin.jsx` | Firebase Auth (`signInWithEmailAndPassword`) | Firebase Auth user | Implemented |
| Admin route protection | `src/components/ProtectedRouteWrapper.jsx` | None (client-side `isAdmin` claim) | Firebase Auth custom claim `admin` | Implemented |
| 15-min inactivity auto-logout | `src/context/AuthContext.jsx` | None | None | Implemented |
| Media upload (drag-drop / input) | `src/pages/AdminUpload.jsx` | `POST /api/uploadPublitio`, `POST /api/uploadVimeo` | `videos` (Firestore) | Implemented |
| Video library list | `src/pages/AdminVideos.jsx` | `getVideos()` → Firestore | `videos` | Implemented |
| Search library | `src/pages/AdminVideos.jsx` | None (client-side filter) | `videos` | Implemented |
| Category filter | `src/pages/AdminVideos.jsx` | None (client-side filter) | `videos.category` | Implemented |
| Edit video metadata | `src/pages/AdminVideos.jsx` (modal) | `updateVideoMetadata` → Firestore `updateDoc` | `videos` | Implemented |
| Edit description only | `src/pages/AdminVideos.jsx` | `updateVideoDescription` → Firestore | `videos` | Implemented |
| Delete video | `src/pages/AdminVideos.jsx` | `DELETE /api/deletePublitio/:id` or `POST /api/deleteVimeo` + `deleteDoc` | `videos` + external asset | Implemented |
| View/open source asset | `src/pages/AdminVideos.jsx` | None (opens `vid.url` in new tab) | `videos.url` | Implemented |
| Set status (active/draft/archived) | `src/pages/AdminVideos.jsx` | `updateVideoMetadata` | `videos.status` | Implemented |
| Set featured / order / priority | `src/pages/AdminVideos.jsx` | `updateVideoMetadata` | `videos.featured`, `videos.order`, `videos.displaySettings.priority` | Implemented |
| Set page visibility | `src/pages/AdminVideos.jsx` | `updateVideoMetadata` | `videos.pageVisibility` | Implemented |
| Set placement (section + position) | `src/pages/AdminUpload.jsx` + `AdminVideos.jsx` | `updateVideoMetadata` | `videos.placement`, `videos.section` | Implemented |
| Upload storage usage meters | `src/pages/AdminUpload.jsx` | `GET /api/getPublitioUsage`, `GET /api/getVimeoUsage` | None (external APIs) | Implemented |
| Deep audit / ghost purge | `src/pages/AdminUpload.jsx` (`refetch(true)`) | `GET /api/getPublitioUsage?clean=true`, `GET /api/getVimeoUsage` | `videos` (for orphan detection) | Implemented |
| Asset recovery (relink Publitio ID) | `src/pages/AdminUpload.jsx` | `GET /api/getPublitioDetails/:id` + `addDoc` | `videos` | Implemented |
| Database migration (backfill defaults) | `src/pages/AdminUpload.jsx` (`migrateVideos`) | None (direct Firestore `updateDoc`) | `videos` | Implemented |
| Logout | `src/pages/AdminUpload.jsx` | `signOut(auth)` | None | Implemented |

### Features NOT present in admin (no source evidence)

| Feature | Status |
|---|---|
| Admin user management (create/edit other admins) | NOT APPLICABLE — single hardcoded UID in `server/setAdmin.js` |
| Settings / configuration page | NOT APPLICABLE |
| Service / page-content management | NOT APPLICABLE — services text hardcoded in components; data files empty |
| Image upload | NOT APPLICABLE — only `video/mp4`, `video/webm`, `video/quicktime` accepted (`AdminUpload.jsx:289`) |
| Content scheduling | NOT APPLICABLE |
| Comments / moderation | NOT APPLICABLE |
| Admin audit log | NOT APPLICABLE |

---

## 3. CRUD operations implemented

### Create — video upload (`AdminUpload.jsx`)
1. User drops/selects video files; type-filtered to `video/mp4`, `video/webm`, `video/quicktime`.
2. Client generates a 160×90 PNG thumbnail (`processVideo.generateThumbnail`) and extracts duration/resolution (`processVideo.extractMetadata`).
3. User edits title, category, website section/position, description, page visibility.
4. `uploadVideo(file, title, category, "ADMIN", onProgress, metadata)`:
   - size < 100 MB → `POST /api/uploadPublitio` (backend → Publitio)
   - size >= 100 MB → `POST /api/uploadVimeo` (backend → Vimeo TUS session) → client TUS `PATCH` to Vimeo
5. Metadata written to Firestore `videos` collection via `addDoc`.
6. On Firestore failure, status set to `file_fail` with "Retry" that calls `saveMetadataOnly(videoMetadata)`.

### Read — library (`AdminVideos.jsx`)
- `getVideos()` → all docs from `videos` ordered by `createdAt` desc; client-side search + category filter.

### Update — metadata (`AdminVideos.jsx` modal)
- Fields editable: title, description, category, website section, display position, placement, tags, page visibility (6 pages), display settings (autoplay/muted/loop/priority), featured, order, status.
- Writes via `updateVideoMetadata` / `updateVideoDescription`.

### Delete — video (`AdminVideos.jsx` `handleDelete`)
- Confirm dialog → `deleteVideo(id, platform, resourceId)`:
  1. Cloud delete: `DELETE /api/deletePublitio/:id` or `POST /api/deleteVimeo`
  2. `deleteDoc(doc(db,"videos",id))`
  3. Removes from local list.
- Cloud failure is warned but does not block Firestore deletion.

---

## 4. Upload constraints (from source)

| Constraint | Value | Source |
|---|---|---|
| Allowed MIME types | `video/mp4`, `video/webm`, `video/quicktime` | `AdminUpload.jsx:289` |
| Platform split | < 100 MB → Publitio; >= 100 MB → Vimeo | `uploadVideo.js:165` |
| Publitio upload | multipart via backend (multer temp file → stream), temp deleted after | `server/functions/uploadPublitio.js` |
| Vimeo upload | backend creates TUS session; client PATCH uploads directly to Vimeo | `server/functions/uploadVimeo.js`, `uploadVideo.js:300` |
| Thumbnail | client canvas 160×90 PNG data URL | `processVideo.js:31-59`, `uploadVideo.js:396-415` |
| Max Publitio file | not enforced server-side (300s axios timeout) | `uploadPublitio.js:71` |
| Category required | enforced client-side before upload | `AdminUpload.jsx:373-379` |
| Duplicate detection | by title/duration/resolution vs existing library | `AdminUpload.jsx:381-394` |
