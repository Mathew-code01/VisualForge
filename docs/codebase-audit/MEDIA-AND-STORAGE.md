# Media and Storage — VisualForge

**Status:** Read-only audit. All media/storage claims verified from source code. No files were uploaded, deleted, or inspected on any storage provider.

---

## 1. Media approach at a glance

Videos are **not stored in Firebase Storage** despite the Firebase Storage SDK being initialised. Instead:

- Files < 100 MB → uploaded to **Publitio** (external CDN) via the Express backend.
- Files >= 100 MB → uploaded to **Vimeo** (external host) via TUS, orchestrated by the backend.
- Metadata (including public URLs and thumbnails) → Firestore `videos` collection.
- Thumbnails → generated client-side (160×90 canvas PNG data URL) at upload; Publitio also returns `url_thumbnail`.

The frontend writes metadata directly to Firestore; public pages read via `getVideos()` and play through `SmartVideo.jsx`.

---

## 2. Media lifecycle (admin → public)

```
Admin selects file
      ↓
Validate MIME (mp4/webm/quicktime)  [src/pages/AdminUpload.jsx:289]
      ↓
Generate thumbnail (160x90 canvas)  [src/utils/processVideo.js:31]
Extract duration/resolution         [src/utils/processVideo.js:3]
      ↓
size < 100 MB?
      ├─ Yes ──→ POST /api/uploadPublitio ──→ Express multer (temp file in server/uploads/)
      │                                              ↓
      │                                     stream to Publitio API (api.publit.io)
      │                                              ↓
      │                                     temp file deleted (fs.unlinkSync)
      │                                              ↓
      │                                     response: id, url_preview, url_thumbnail, url_download
      └─ No  ──→ POST /api/uploadVimeo ──→ Vimeo TUS session creation
                                                 ↓
                                           client PATCH uploads file to Vimeo
                                                 ↓
                                           response: vimeoId, url=https://vimeo.com/<id>
      ↓
Firestore addDoc(collection "videos") with metadata  [src/firebase/uploadVideo.js:178]
      ↓
Public page getVideos() → Firestore                  [src/firebase/getVideos.js]
      ↓
SmartVideo renders: Vimeo iframe or native <video>   [src/components/SmartVideo.jsx]
```

---

## 3. Upload paths in detail

### Publitio path (< 100 MB)
- Client: `uploadVideo.uploadToPublitio(file, onProgress)` → `XMLHttpRequest POST` to `${API_BASE}/api/uploadPublitio` with `FormData` (`file`).
- API base: `import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"` (`uploadVideo.js:24`).
- Backend: `server/index.js:71` `app.post("/api/uploadPublitio", upload.single("file"), uploadPublitio)`.
- Handler: `server/functions/uploadPublitio.js` — builds sha1 signature (`api_timestamp + api_nonce + API_SECRET`), posts multipart to `https://api.publit.io/v1/files/create/jaqgrAZT`, streams `req.file.path`, deletes temp file on success/failure.
- Response fields used: `id` (→ `resourceId`), `url_preview` (→ `url`), `url_thumbnail` (→ `thumbnail`), `url_download` (→ `download`), `platform: "publitio"`.
- No file-size or MIME validation on the backend; multer accepts any file under `dest: "uploads/"`.
- **Auth gap:** the mounted route has no `checkAdmin` (`SECURITY-AUDIT.md`).

### Vimeo path (>= 100 MB)
- Client: `uploadVideo.uploadToVimeo(file, title, onProgress)` → `POST /api/uploadVimeo` with JSON `{ title, size }`.
- Backend: `server/functions/uploadVimeo.js` — `POST https://api.vimeo.com/me/videos` with TUS approach, returns `uploadUrl` and `vimeoId`.
- Client: `uploadTusChunk(uploadUrl, file, onProgress)` → `XMLHttpRequest PATCH` with `Content-Type: application/offset+octet-stream`, `Tus-Resumable: 1.0.0`, `Upload-Offset: 0`, sends whole file in one request.
- Response: `{ platform: "vimeo", url: "https://vimeo.com/<vimeoId>", resourceId: vimeoId }`.

---

## 4. Storage locations

| Asset | Where stored | How referenced | Source |
|---|---|---|---|
| Video file (<100MB) | Publitio CDN | `url` = `url_preview`, `resourceId` = Publitio id | `uploadPublitio.js` response |
| Video file (>=100MB) | Vimeo | `url` = `https://vimeo.com/<id>`, `resourceId` = Vimeo id | `uploadVimeo.js` response |
| Thumbnail | Publitio `url_thumbnail` OR client 160×90 PNG data URL | `thumbnail` field | `uploadPublitio.js`, `processVideo.js` |
| Metadata | Firestore `videos` collection | document ID | `uploadVideo.js` |
| Temp upload file | `server/uploads/` (multer dest) | deleted after upload | `server/index.js:24` |
| Firebase Storage | SDK initialised (`getStorage`) | **Not used for video files** | `src/firebase/config.js:29` |

`server/uploads/` was empty at audit time (temp files are deleted immediately after upload).

---

## 5. Public media delivery

- `getVideos()` (`src/firebase/getVideos.js:8`) queries `collection(db,"videos")` ordered by `createdAt` desc; no filtering by `status`/`pageVisibility` at query level.
- Public pages (`Home`, `Work`, `About`, `Contact`, `Insights`, `Services`) load all videos, then select hero/featured projects by array position.
- `Work.jsx` filters by `category` client-side and renders `SmartVideo` previews.
- `WorkDetail.jsx` renders `VideoPlayer`: Vimeo iframe (`https://player.vimeo.com/video/<id>?badge=0&...&app_id=58479`) or native `<video src={work.url} poster={work.thumbnail} controls>`.
- `SmartVideo.jsx` (used on Home/Work/About/Contact/Insights/Services): Vimeo iframe with `background=1&autoplay=...&muted=1&loop=1&title=0&byline=0&portrait=0` or native `<video muted loop playsInline preload="metadata">`; lazy-rendered via `IntersectionObserver` (threshold 0.45, rootMargin 200px); play/pause on visibility.
- Video access: **public** — URLs are published on Publitio/Vimeo and embedded directly; no signed URLs, no private-container enforcement found.

---

## 6. Deletion

- Triggered in `AdminVideos.jsx` `handleDelete` (`AdminVideos.jsx:126-139`).
- `src/firebase/deleteVideo.js:8-43`:
  1. If `platform === "publitio"` → `DELETE ${API_BASE}/api/deletePublitio/${resourceId}`.
  2. If `platform === "vimeo"` → `POST ${API_BASE}/api/deleteVimeo` with `{ resourceId }`.
  3. Cloud failures are caught and warned but **do not block** Firestore deletion (`deleteDoc`).
  4. `deleteDoc(doc(db,"videos",id))` always attempted; if it fails → error "Metadata wipe failed."
- **Orphaned-media risk:** if cloud delete fails, the external asset remains while the Firestore doc is removed (dangling media on Publitio/Vimeo). No cleanup job for the reverse case.

---

## 7. Thumbnail generation

- Client-side only, at upload time: `processVideo.generateThumbnail(file)` creates a `<video>`, seeks to `currentTime = 0.1`, draws to a 160×90 `<canvas>`, returns `canvas.toDataURL("image/png")` (`processVideo.js:31-59`).
- `uploadVideo.js:369` has a duplicate `generateThumbnail` (160×90, at `currentTime = 0.1`) — near-duplicate implementation.
- Publitio also provides `url_thumbnail` which overwrites/ supplements the client thumbnail on Publitio uploads.
- No server-side thumbnail generation or transcoding found.

---

## 8. File validation, limits, processing

| Item | Finding | Source |
|---|---|---|
| Allowed MIME types | `video/mp4`, `video/webm`, `video/quicktime` | `AdminUpload.jsx:289` |
| Backend MIME validation | None (multer accepts any file) | `server/index.js:24,71` |
| Max file size | Not enforced server-side; Publitio upload axios timeout 300s | `uploadPublitio.js:71` |
| Platform split | <100 MB Publitio / >=100 MB Vimeo | `uploadVideo.js:165` |
| Transcoding | None | — |
| Background jobs / queues | None | — |
| Virus scanning | None | — |
| Image upload | Not supported | — |

---

## 9. Media-related risks

| Risk | Severity | Evidence |
|---|---|---|
| Orphaned media: cloud delete may fail while Firestore doc is removed | MEDIUM | `deleteVideo.js:24-34` continues despite cloud error |
| Dangling references: Firestore doc deleted but external asset remains | MEDIUM | same as above; no reverse cleanup |
| Unauthenticated upload to Publitio (mounted route lacks `checkAdmin`) | HIGH | `server/index.js:71` vs unused `server/routes/upload.js` |
| No backend file-type/size validation | MEDIUM | multer `dest:"uploads/"`, no filters |
| Public exposure: all video URLs directly embeddable, no signed URLs | INFO | `SmartVideo.jsx`, `WorkDetail.jsx` |
| Missing thumbnails fallback | LOW | `videoPlaceholder` used when thumbnail null |
| Firebase Storage SDK initialised but unused (confusing) | INFO | `src/firebase/config.js:29` |
| Duplicate `generateThumbnail` implementation | LOW | `processVideo.js:31` vs `uploadVideo.js:396` |
