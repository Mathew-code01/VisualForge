# Architecture — VisualForge

**Status:** Read-only audit. All component, route, and flow claims are grounded in source code. Mermaid diagrams are syntactically checked where feasible.

---

## 1. Application type (verified)

**Hybrid SPA + separate API backend**, not Laravel, not monolithic PHP.

- Frontend: React 18 SPA, Vite dev server on port 5173, production build to `dist/`.
- Backend: Express (v5.2.1) Node.js server on port 3000 (local), Render in production.
- Proxy: `vite.config.js` proxies `/api` → `http://localhost:3000`.
- Database: Firebase Firestore (NoSQL), single `videos` collection.
- Auth: Firebase Auth (email/password) + custom `admin` claim.
- Media: Publitio (<100 MB) and Vimeo (>= 100 MB), orchestrated via backend; metadata in Firestore.

---

## 2. High-level architecture (Mermaid)

```mermaid
flowchart TD
    subgraph Client_Browser["Client Browser (React SPA, Vite dev :5173 / build dist/")]
        Router[react-router-dom createBrowserRouter]
        AuthCtx[AuthContext: Firebase Auth + isAdmin claim]
        Pages[Public pages: Home, Work, WorkDetail, About, Contact, Insights, Services]
        AdminPages[Admin pages: AdminLogin, AdminUpload, AdminVideos]
        FirebaseClient[Firebase client SDK: auth, firestore, storage]
        SmartVideo[SmartVideo: Vimeo iframe / native video]
    end

    subgraph Backend["Backend: Express (server/, :3000 local, Render prod)"]
        MW[checkAdmin middleware: verify ID token + admin claim]
        PublitioUpload[POST /api/uploadPublitio: multer -> Publitio stream]
        PublitioDelete[DELETE /api/deletePublitio/:id]
        PublitioDetails[GET /api/getPublitioDetails/:id]
        PublitioUsage[GET /api/getPublitioUsage ?clean=true]
        VimeoUpload[POST /api/uploadVimeo: TUS session]
        VimeoDelete[POST /api/deleteVimeo]
        VimeoUsage[GET /api/getVimeoUsage]
    end

    subgraph Firebase["Firebase (Google)"]
        Auth[Firebase Auth]
        Firestore[Firestore: videos collection]
        Storage[Firebase Storage: initialized, minimally used]
    end

    subgraph ExternalMedia["External media hosts"]
        Publitio[Publitio CDN (api.publit.io)]
        Vimeo[Vimeo (api.vimeo.com / player.vimeo.com)]
    end

    Client_Browser -->|"/api" proxy| Backend
    Client_Browser -->|direct SDK| Firebase
    FirebaseClient -->|read videos| Firestore
    FirebaseClient -->|write metadata| Firestore
    AdminPages -->|upload file (xhr/fetch)| PublitioUpload
    AdminPages -->|delete video| PublitioDelete & VimeoDelete
    AdminPages -->|usage meters| PublitioUsage & VimeoUsage
    Backend -.->|verify token| Auth
    Backend -->|server-to-server API| Publitio
    Backend -->|server-to-server API| Vimeo
    FirebaseClient -->|signIn / getIdToken| Auth
    SmartVideo -->|embed / src| Vimeo & Publitio
```

---

## 3. Frontend rendering lifecycle

1. `index.html` loads the app: Google Fonts, then a **hardcoded Firebase client config** initialises Firebase and exposes `window.db`, `window.storage`, `window.firebaseAuth`, `window.firebaseSignIn`, `window.firebaseOnAuthStateChanged` globally (`index.html:213-260`). Separately, `src/firebase/config.js` initialises the module Firebase SDK used by the app (`auth`, `db`, `storage`).
2. `src/main.jsx` mounts `<StrictMode><AuthProvider><RouterProvider router={router} /></AuthProvider></StrictMode>` into `#root`.
3. Router (`createBrowserRouter`) uses `MainLayout` as the root route element; public and admin pages are children; `*` falls back to `NotFound`.
4. `MainLayout` renders `Loader` (keyed by pathname to remount on route change), `ScrollToTop`, `SiteHeader`, `<Outlet />`, `SiteFooter`.
5. Each page calls `getVideos()` from `src/firebase/uploadVideo.js` on mount to fetch the Firestore `videos` collection (`orderBy createdAt desc`), then renders sections with Framer Motion animations (`useReducedMotion`, `whileInView`, `stagger`).
6. Styling: plain CSS files co-located under `src/styles/components/` and `src/styles/pages/`; theme tokens in `src/styles/theme.css`; layout in `layout.css`; globals in `globals.css`. No CSS framework.

---

## 4. Backend request lifecycle

1. Client sends `POST /api/uploadPublitio` (multipart `file`) or other `/api/*` calls. Vite dev proxy forwards `/api` to `http://localhost:3000`; production calls `https://visualforge-backend.onrender.com/api/*`.
2. `server/index.js`: Express app, `cors()`, `express.json()`, `multer({dest:"uploads/"})`.
3. Route matching in `index.js` (NOT `server/routes/upload.js`, which is defined but never imported/mounted):
   - `GET /api/getPublitioUsage`, `GET /api/getPublitioDetails/:id`
   - `POST /api/uploadPublitio` (multer single "file") — **no `checkAdmin`**
   - `DELETE /api/deletePublitio/:id`
   - `GET /api/getVimeoUsage`, `POST /api/uploadVimeo`, `POST /api/deleteVimeo`
4. Handlers call Publitio or Vimeo server APIs with HMAC-SHA1 signatures (Publitio) or Bearer tokens (Vimeo). Publitio upload streams the multer temp file then deletes it (`fs.unlinkSync`).
5. JSON response returned to client.

---

## 5. Authentication lifecycle

**Frontend (client-side Firebase Auth):**
1. User submits email/password at `/admin-login` (`AdminLogin.jsx`).
2. `signInWithEmailAndPassword(auth, email, password)`; on success, `getIdTokenResult(true)` and check `tokenResult.claims.admin === true`.
3. If admin → redirect to `/admin-upload`; if not admin → sign out and show error.
4. Max 5 failed attempts → "locked" view that redirects to `/` after a 6-second countdown.
5. `AuthContext` listens via `onAuthStateChanged`; sets `user`, `isAdmin` (from ID token claims), `loading`; 15-minute inactivity auto-logout (`mousemove`/`keypress` reset).
6. Admin pages wrapped in `ProtectedRouteWrapper`: while `loading` shows pulse; while `!isAdmin` navigates to `/admin-login`; otherwise renders children.

**Backend (token verification for media mutating endpoints):**
- `checkAdmin` (`server/middleware/auth.js`) verifies the Firebase ID token from `Authorization: Bearer <token>` via `admin.auth().verifyIdToken(token)` and requires `decodedToken.admin === true`.
- **Gap:** `server/routes/upload.js` defines a `checkAdmin`-protected `POST /uploadPublitio`, but this router is **not mounted** in `server/index.js`. The mounted `POST /api/uploadPublitio` in `index.js` has **no `checkAdmin`**, so it is reachable without authentication. (See `SECURITY-AUDIT.md`.)

**Admin provisioning:** `server/setAdmin.js` sets `admin: true` custom claim on a hardcoded UID (`0ba7bcxN0fVlQZwH2blHmbikb103`) using `serviceAccount.json`. One-time setup script, not a user-management UI.

---

## 6. Database interaction

- No ORM, no migrations folder, no models directory. Firestore is schemaless; structure is implied by client code.
- Collection: `videos` (`src/firebase/uploadVideo.js` `addDoc(collection(db,"videos"), …)`, `getDocs(query(collection(db,"videos"), orderBy("createdAt","desc")))`, `deleteDoc(doc(db,"videos",id))`, `updateDoc(doc(db,"videos",id), …)`).
- Document shape: `DEFAULT_VIDEO_CONTROL` in `src/firebase/videoSchema.js` plus runtime fields (`title`, `category`, `uploaderId`, `createdAt`, `size`, `duration`, `resolution`, `thumbnail`, `platform`, `url`, `resourceId`, `description`, `tags`, `placement`, `section`, `status`, `featured`, `order`, `displaySettings`, `pageVisibility`).
- Frontend writes directly to Firestore (no backend API for video CRUD). Firestore security rules are **not in the repository** (managed in Firebase console) — `UNVERIFIED`.

---

## 7. Content management lifecycle (admin → public)

1. Admin uploads a video file in `AdminUpload.jsx`.
2. Client validates type (`video/mp4`, `video/webm`, `video/quicktime`), generates a 160×90 canvas thumbnail (`processVideo.generateThumbnail`), extracts duration/resolution (`processVideo.extractMetadata`).
3. `uploadVideo(file, title, category, "ADMIN", onProgress, metadata)`:
   - size < 100 MB → `POST /api/uploadPublitio` (backend → Publitio) → returns `{id, url_preview, url_thumbnail, url_download, platform:"publitio"}`.
   - size >= 100 MB → `POST /api/uploadVimeo` (backend → Vimeo TUS session) → client TUS `PATCH` uploads directly to Vimeo → returns `{vimeoId, url:"https://vimeo.com/<id>", platform:"vimeo"}`.
4. Client writes metadata doc to Firestore `videos` collection (`addDoc`).
5. Public pages (`Home`, `Work`, `WorkDetail`, `About`, `Contact`, `Insights`, `Services`) call `getVideos()` → Firestore → render `SmartVideo` (Vimeo iframe or native video) using `url`, `thumbnail`, `resourceId`, `platform`.
6. Admin can edit metadata (`updateVideoMetadata`), update description (`updateVideoDescription`), or delete (`deleteVideo`: cloud delete + `deleteDoc`).

---

## 8. Media lifecycle (Mermaid)

```mermaid
flowchart LR
    AdminUI[AdminUpload: file input / drag-drop]
    Validate[Validate type: mp4/webm/quicktime]
    Thumb[Client thumbnail 160x90 canvas + metadata]
    Branch{size < 100 MB?}
    PublitioPath[POST /api/uploadPublitio -> Express multer -> Publitio stream -> temp file deleted]
    VimeoPath[POST /api/uploadVimeo -> TUS session -> client PATCH to Vimeo]
    Firestore[Firestore videos doc: addDoc]
    PublicAPI[getVideos(): Firestore orderBy createdAt desc]
    PublicUI[SmartVideo: Vimeo iframe or native video]
    DeleteUI[AdminVideos: deleteVideo]
    CloudDelete[DELETE /api/deletePublitio or POST /api/deleteVimeo]
    FSDelete[deleteDoc Firestore]

    AdminUI --> Validate --> Thumb --> Branch
    Branch -->|Yes| PublitioPath
    Branch -->|No| VimeoPath
    PublitioPath --> Firestore
    VimeoPath --> Firestore
    Firestore --> PublicAPI --> PublicUI
    DeleteUI --> CloudDelete & FSDelete
```

---

## 9. Major subsystems and their boundaries

| Subsystem | Files | Boundary / note |
|---|---|---|
| Public frontend | `src/pages/*`, `src/components/*`, `src/layouts/MainLayout.jsx` | React SPA; reads Firestore directly; no backend calls except via `uploadVideo` for media ops |
| Router | `src/main.jsx` | Single source of routes; `App.jsx` is dead |
| Auth | `src/context/AuthContext.jsx`, `src/firebase/config.js`, `src/pages/AdminLogin.jsx` | Firebase client auth + `isAdmin` claim |
| Route protection | `src/components/ProtectedRouteWrapper.jsx`, `ProtectedRoute.jsx` | Client-side only; backend `checkAdmin` exists but is not applied to the mounted upload route |
| Media upload | `src/firebase/uploadVideo.js`, `server/functions/uploadPublitio.js`, `uploadVimeo.js`, `server/index.js` | Split: client decides platform, backend talks to Publitio/Vimeo |
| Media library | `src/pages/AdminVideos.jsx`, `src/firebase/deleteVideo.js`, `src/firebase/uploadVideo.js` | List, edit, delete |
| Storage usage | `src/firebase/useStorageUsage.js`, `server/functions/getPublitioUsage.js`, `getVimeoUsage.js` | Reads cloud usage; optional ghost purge |
| Data constants | `src/components/admin/AdminShared.jsx`, `src/utils/AdminShared.js` | Duplicated `CATEGORIES`, `WEBSITE_SECTIONS` |
| Styling | `src/styles/theme.css`, `layout.css`, `globals.css`, per-component/page CSS | Plain CSS; no framework |

---

## 10. Entry points (summary)

| Entry | Purpose |
|---|---|
| `index.html` | Browser entry; loads Firebase globally + app script `/src/main.jsx` |
| `src/main.jsx` | React root, AuthProvider, browser router with all routes |
| `server/index.js` | Express backend entry; listens on `PORT` (default 3000) |
| `server/setAdmin.js` | One-time admin claim setup script |
| `vite.config.js` | Vite config: React plugin, `/api` proxy |
