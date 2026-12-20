# Dependency Map — VisualForge

**Status:** Read-only audit. All relationships are traced from source code imports and calls.

---

## 1. Frontend → backend → external dependency chain

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React SPA, :5173 / dist/)"]
        Pages[Public + Admin pages]
        FirebaseClient[Firebase client SDK]
        Upload[uploadVideo.js: upload/delete/metadata]
        SmartVideo[SmartVideo: playback]
        Usage[useStorageUsage.js: usage meters]
    end

    subgraph Backend["Backend (Express, :3000 / Render)"]
        API[/api/* routes in server/index.js]
        Multer[multer temp file in server/uploads/]
    end

    subgraph Firebase["Firebase (Google)"]
        Auth[Auth]
        FS[Firestore: videos]
        ST[Storage: initialised, unused]
    end

    subgraph External["External media hosts"]
        Publitio[Publitio CDN]
        Vimeo[Vimeo]
    end

    Pages -->|direct SDK read/write| FirebaseClient
    FirebaseClient -->|firestore| FS
    FirebaseClient -->|auth| Auth
    Upload -->|POST /api/uploadPublitio| API
    Upload -->|POST /api/uploadVimeo + TUS PATCH| API
    Upload -->|DELETE/POST /api/delete*| API
    Usage -->|GET /api/get*Usage| API
    API -->|server-to-server| Publitio
    API -->|server-to-server| Vimeo
    Multer -->|temp file| Publitio
    SmartVideo -->|embed/src| Vimeo
    SmartVideo -->|src| Publitio
    FS -.->|orphan detection (?clean=true)| API
```

---

## 2. Frontend internal dependency map

| Module | Depends on | Used by |
|---|---|---|
| `src/main.jsx` | `AuthContext`, all pages, `MainLayout`, `ScrollToTop`, `ProtectedRouteWrapper` | `index.html` (entry) |
| `src/layouts/MainLayout.jsx` | `SiteHeader`, `SiteFooter`, `Loader`, `ScrollToTop` | router root layout |
| `src/pages/Home.jsx` | `getVideos` (`uploadVideo.js`), `SmartVideo`, home subcomponents | route `/` |
| `src/pages/Work.jsx` | `getVideos`, `SmartVideo`, work subcomponents, trusted logos | route `/work` |
| `src/pages/WorkDetail.jsx` | `getVideos` | route `/work/:id` |
| `src/pages/About.jsx`, `Contact.jsx`, `Insights.jsx`, `Services.jsx` | `getVideos`, `SmartVideo`, respective subcomponents | respective routes |
| `src/pages/AdminUpload.jsx` | `uploadVideo`, `getVideos`, `saveMetadataOnly`, `linkExistingPublitioVideo`, `migrateVideos`, `useStorageUsage`, `processVideo`, `AdminShared`, `AdminNavigation`, `auth` | route `/admin-upload` |
| `src/pages/AdminVideos.jsx` | `getVideos`, `updateVideoDescription`, `updateVideoMetadata`, `deleteVideo`, `AdminShared`, `AdminNavigation` | route `/admin-videos` |
| `src/pages/AdminLogin.jsx` | `auth` (`signInWithEmailAndPassword`, `sendPasswordResetEmail`) | route `/admin-login` |
| `src/components/SmartVideo.jsx` | none (pure playback component) | many pages |
| `src/components/admin/AdminShared.jsx` | `lucide-react`, `adminShared.css` | `AdminUpload`, `AdminVideos` |
| `src/utils/processVideo.js` | none | `AdminUpload` |
| `src/firebase/config.js` | `firebase` SDK | all firebase modules |
| `src/context/AuthContext.jsx` | `firebase/config` (`auth`) | `main.jsx` (`AuthProvider`) |

### Duplicated / potentially dead modules
- `src/firebase/uploadVideo.js` `generateThumbnail` duplicates `src/utils/processVideo.js` `generateThumbnail`.
- `src/components/admin/AdminShared.jsx` duplicates `src/utils/AdminShared.js`.
- `src/data/*.js` (services, capabilities, process, projects, testimonials, socials, navigation) are empty — components hardcode their data instead.
- `src/pages/ServiceDetail.jsx` is empty (0 bytes) and unrouted.
- `src/App.jsx` is entirely commented-out legacy code.

---

## 3. Backend internal dependency map

| Module | Depends on | Exposes / mounts |
|---|---|---|
| `server/index.js` | `express`, `cors`, `dotenv`, `multer`, all `server/functions/*` | mounts all `/api/*` routes; listens on `PORT` |
| `server/middleware/auth.js` | `firebase-admin` | exports `checkAdmin` (unused on mounted routes) |
| `server/firebaseAdmin.js` | `firebase-admin`, env `FIREBASE_*` | exports `db` (Firestore), `admin` |
| `server/functions/uploadPublitio.js` | `axios`, `form-data`, `fs`, `crypto`, env `PUBLITIO_*` | default handler |
| `server/functions/uploadVimeo.js` | `node-fetch`, env `VIMEO_ACCESS_TOKEN` | default handler |
| `server/functions/deletePublitio.js` | `node-fetch`, `crypto`, env `PUBLITIO_*` | default handler |
| `server/functions/deleteVimeo.js` | `node-fetch`, env `VIMEO_ACCESS_TOKEN` | default handler |
| `server/functions/getPublitioUsage.js` | `node-fetch`, `crypto`, `firebaseAdmin.js` `db`, env `PUBLITIO_*` | default handler |
| `server/functions/getVimeoUsage.js` | `node-fetch`, `firebaseAdmin.js` `db`, env `VIMEO_ACCESS_TOKEN` | default handler |
| `server/routes/upload.js` | `express`, `checkAdmin`, `uploadPublitio` | exports router — **not mounted** |
| `server/setAdmin.js` | `firebase-admin`, `serviceAccount.json` | one-time admin claim script |

---

## 4. External service dependencies

| Service | Used by | Purpose | Env var | Failure mode if missing |
|---|---|---|---|---|
| Firebase Auth | `src/firebase/config.js`, `AuthContext.jsx`, `AdminLogin.jsx` | Authentication | `VITE_FIREBASE_*` | Login breaks |
| Firebase Firestore | `src/firebase/uploadVideo.js`, `getVideos.js`, `deleteVideo.js`, `migrateVideos.js` | Video metadata | `VITE_FIREBASE_*` | Videos won't load/save |
| Firebase Storage | `src/firebase/config.js` (`getStorage`) | Initialised only; not used for media | `VITE_FIREBASE_*` | None (unused) |
| Firebase Admin | `server/firebaseAdmin.js`, `middleware/auth.js`, `setAdmin.js` | Backend auth verification + one-time admin setup | `FIREBASE_*` (server/.env) | Token verify + admin setup fail |
| Publitio | `server/functions/uploadPublitio.js`, `deletePublitio.js`, `getPublitioUsage.js`, `getPublitioDetails` | Video hosting/CDN (<100MB) | `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET` | Upload/delete/usage fail |
| Vimeo | `server/functions/uploadVimeo.js`, `deleteVimeo.js`, `getVimeoUsage.js` | Video hosting (>=100MB) | `VIMEO_ACCESS_TOKEN` | Upload/delete/usage fail |
| Render | `server/index.js` host | Backend hosting | `VITE_BACKEND_URL` (frontend) | Backend unreachable |
| Google Fonts | `index.html` | Typography | none | Falls back to system fonts |

---

## 5. Critical dependency risks

| Risk | Dependency affected | Impact |
|---|---|---|
| Backend upload route unauthenticated | `server/index.js:71` (`POST /api/uploadPublitio`) | Anyone can upload to Publitio |
| Backend env secrets on disk | `server/.env` (Publitio keys, Vimeo token, Firebase private key) | Credential exposure if committed/leaked |
| Firestore rules not in repo | `videos` collection | Unverified client write authorization |
| Single hardcoded admin UID | `server/setAdmin.js:12` | No scalable admin provisioning |
| External media hard dependency | Publitio / Vimeo | Site video playback breaks if either service fails or credentials expire |
| `routes/upload.js` not mounted | `checkAdmin` middleware | Dead code; false impression of protection |
| No backend submission for contact/newsletter | Contact/Insights forms | Forms are frontend-only (no actual message delivery) |
