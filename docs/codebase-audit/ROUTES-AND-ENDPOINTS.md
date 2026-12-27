# Routes and Endpoints — VisualForge

**Status:** Read-only audit. All routes verified from source code (`src/main.jsx`, `server/index.js`). No endpoints were probed against the live server.

---

## 1. Frontend routes (React Router, `createBrowserRouter`)

Defined in `src/main.jsx:30-63`. Root layout `MainLayout` wraps all children; `*` falls back to `NotFound`.

| Route | Page/source | Public or admin | Auth required | Purpose |
|---|---|---|---|---|
| `/` | `Home.jsx` | Public | No | Homepage: hero video, featured work, services, process, stats, CTA |
| `/services` | `Services.jsx` | Public | No | Services/capabilities page |
| `/work` | `Work.jsx` | Public | No | Portfolio index with category filtering and masonry grid |
| `/work/:id` | `WorkDetail.jsx` | Public | No | Individual portfolio detail with video player, prev/next, booking mailto |
| `/insights` | `Insights.jsx` | Public | No | Insights/blog index (articles, categories, resources, newsletter) |
| `/about` | `About.jsx` | Public | No | About page |
| `/contact` | `Contact.jsx` | Public | No | Contact page with form (frontend-only submission) |
| `/admin-login` | `AdminLogin.jsx` | Admin entry | No (login) | Admin login via Firebase Auth |
| `/admin-upload` | `AdminUpload.jsx` | Admin | Yes (`isAdmin`) | Media upload workspace; wrapped in `ProtectedRouteWrapper` |
| `/admin-videos` | `AdminVideos.jsx` | Admin | Yes (`isAdmin`) | Video library management; wrapped in `ProtectedRouteWrapper` |
| `*` | `NotFound.jsx` | Public | No | 404 fallback |

**Notes:**
- `ServiceDetail.jsx` exists but is **empty** (0 bytes) and is **not referenced** in the router; `/services/:id` is not a route.
- `Insights.jsx` links to `/insights/<article-id>` (e.g. `/insights/clarity-over-creativity`) but no route exists for these; they resolve to `NotFound`.
- `App.jsx` contains a commented-out legacy router referencing a removed `/portfolio` route; it is not used.

---

## 2. Backend API routes (Express, `server/index.js`)

The mounted routes are in `server/index.js:27-79`. Base path locally `http://localhost:3000`; production `https://visualforge-backend.onrender.com`. The Vite dev server proxies `/api` to `http://localhost:3000` (`vite.config.js:7-9`).

> **Important discrepancy:** `server/routes/upload.js` defines an Express router with `checkAdmin`-protected `POST /uploadPublitio`, but that router is **never imported or mounted** in `server/index.js`. The mounted `POST /api/uploadPublitio` in `index.js:71` uses `multer.single("file")` directly with **no `checkAdmin`**, so it is reachable without authentication.

| Method | Endpoint | Handler source | Auth | Middleware | Purpose |
|---|---|---|---|---|---|
| GET | `/api/getPublitioUsage` | `server/index.js:27` (`getPublitioUsage`) | Public | none | Publitio storage usage (file count, MB, percent vs limit) |
| GET | `/api/getPublitioDetails/:id` | `server/index.js:34` (inline) | Public | none | Publitio file metadata by ID (sha1-signed) |
| POST | `/api/uploadPublitio` | `server/index.js:71` (`uploadPublitio`) | **None** | `multer.single("file")` | Upload file to Publitio (<100 MB); streams temp file then deletes it |
| DELETE | `/api/deletePublitio/:id` | `server/index.js:73` (`deletePublitio`) | Public | none | Delete a Publitio file by ID |
| GET | `/api/getVimeoUsage` | `server/index.js:75` (`getVimeoUsage`) | Public | none | Vimeo storage usage (GB, quota, percent) |
| POST | `/api/uploadVimeo` | `server/index.js:77` (`uploadVimeo`) | Public | none | Create Vimeo TUS upload session; returns `uploadUrl` + `vimeoId` |
| POST | `/api/deleteVimeo` | `server/index.js:79` (`deleteVimeo`) | Public | none | Delete a Vimeo video by `resourceId` (body) |

### Endpoint detail table

**GET /api/getPublitioUsage**
- Source: `server/functions/getPublitioUsage.js`
- Auth: None
- Input: query `clean=true` (optional) triggers ghost-file purge against Firestore `videos` collection
- Output: `{ success, usedMB, fileCount, limitMB, percent }`
- DB: reads Firestore `videos` (via `firebaseAdmin.js` `db`) only when `clean=true`
- Frontend consumer: `src/firebase/useStorageUsage.js`

**GET /api/getPublitioDetails/:id**
- Source: `server/index.js:34-68` (inline handler)
- Auth: None
- Input: URL param `id`
- Output: Publitio file metadata or `{success:false, error}`
- DB: none
- Frontend consumer: `src/firebase/uploadVideo.js` (`getPublitioDetails`, `linkExistingPublitioVideo`, `recoverGhostAsset`)

**POST /api/uploadPublitio**
- Source: `server/functions/uploadPublitio.js` (called by `index.js:71`)
- Auth: **None** on mounted route (gap; see `SECURITY-AUDIT.md`)
- Input: multipart form `file` (+ Publitio signature params generated server-side)
- Output: `{ success:true, platform:"publitio", id, resourceId, url, thumbnail, download }` or `{error}`
- DB: none (metadata written separately by frontend to Firestore)
- Frontend consumer: `src/firebase/uploadVideo.js` `uploadToPublitio`

**DELETE /api/deletePublitio/:id**
- Source: `server/functions/deletePublitio.js`
- Auth: None
- Input: URL param `id`
- Output: `{success:true}` or `{error}`
- DB: none
- Frontend consumer: `src/firebase/uploadVideo.js` `deletePublitio` (called by `deleteVideo`)

**GET /api/getVimeoUsage**
- Source: `server/functions/getVimeoUsage.js`
- Auth: None
- Input: none
- Output: `{ success, usedGB, totalGB, percent }`; purges incomplete Vimeo uploads not in Firestore
- DB: reads Firestore `videos` to detect orphans
- Frontend consumer: `src/firebase/useStorageUsage.js`

**POST /api/uploadVimeo**
- Source: `server/functions/uploadVimeo.js`
- Auth: None
- Input: JSON `{ title, size }`
- Output: `{ success:true, uploadUrl, vimeoId }` or `{error}`
- DB: none
- Frontend consumer: `src/firebase/uploadVideo.js` `uploadToVimeo` (then client TUS PATCH to Vimeo)

**POST /api/deleteVimeo**
- Source: `server/functions/deleteVimeo.js`
- Auth: None
- Input: JSON `{ resourceId }`
- Output: `{success:true}` or `{success:false, error}`
- DB: none
- Frontend consumer: `src/firebase/uploadVideo.js` `deleteVimeo` (called by `deleteVideo`)

---

## 3. Middleware

| Middleware | File | Where applied | Effect |
|---|---|---|---|
| `cors()` | `server/index.js:20` | All Express routes | `cors` package with default options (all origins) |
| `express.json()` | `server/index.js:21` | All Express routes | JSON body parsing |
| `multer({dest:"uploads/"}).single("file")` | `server/index.js:24,71` | `POST /api/uploadPublitio` only | Saves uploaded file to `server/uploads/` temp; exposes `req.file` |
| `checkAdmin` | `server/middleware/auth.js` | **Not applied to any mounted route** (only defined in unused `server/routes/upload.js`) | Verifies Firebase ID token; requires `admin === true` claim; 401/403 otherwise |

---

## 4. Route/auth gaps (security-relevant)

1. `POST /api/uploadPublitio` (mounted in `index.js`) lacks `checkAdmin` — unauthenticated file upload to Publitio is possible.
2. All backend `/api/*` endpoints are public (no auth) except the intent expressed in the unused `routes/upload.js`.
3. Frontend video CRUD writes directly to Firestore from the client with no intermediary backend authorization; enforcement depends on Firestore Security Rules, which are **not in the repository**.
4. `server/routes/upload.js` (with `checkAdmin`) is dead code — never mounted.
