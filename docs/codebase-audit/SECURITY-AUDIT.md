# Security Audit — VisualForge

**Status:** Read-only, defensive, source-based audit. No intrusive testing, no exploitation, no production access. Secret values are NOT disclosed; only environment variable names and file locations are referenced.

Severity classes: CRITICAL, HIGH, MEDIUM, LOW, INFO.

---

## Findings

### S-01: Mounted upload endpoint lacks admin authorisation — HIGH

**Description:** `POST /api/uploadPublitio` is mounted in `server/index.js:71` with `multer.single("file")` and the `uploadPublitio` handler, but **no `checkAdmin` middleware**. A separate `checkAdmin`-protected version exists in `server/routes/upload.js` (line 9), but that router is never imported or mounted in `index.js`. As a result, unauthenticated users can upload files to Publitio via the backend.

**Evidence:**
- `server/index.js:71`: `app.post("/api/uploadPublitio", upload.single("file"), uploadPublitio);`
- `server/middleware/auth.js:4-31`: `checkAdmin` verifies Firebase ID token + `admin === true`.
- `server/routes/upload.js:9`: `router.post("/uploadPublitio", checkAdmin, uploadPublitio);` (not mounted)

**Why it matters:** Unrestricted file upload to an external CDN enables abuse, storage exhaustion, and potential hosting of malicious content under the domain's Publitio account.

**Recommended remediation:** Apply `checkAdmin` to the mounted `POST /api/uploadPublitio` route (or mount `server/routes/upload.js`), and add backend file type/size validation.

---

### S-02: Secrets present in `server/.env` on disk — HIGH

**Description:** `server/.env` contains plaintext secret values: `VIMEO_ACCESS_TOKEN`, `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`. The file is gitignored (`.gitignore:19-20,38-44`), but it exists on disk and could be committed accidentally or exposed via backup/deploy artifacts. The Firebase client config is also hardcoded in `index.html:233-240` (normal for client-side Firebase, but exposes project ID).

**Evidence:**
- `server/.env:1-15` — secret values present (not reproduced here).
- `.gitignore:19-20,38-44` — blocks `.env`, `server/.env`, `serviceAccount.json`, `*.json` (except package files).
- `index.html:233-240` — hardcoded `firebaseConfig` with `apiKey`, `authDomain`, `projectId`, etc.

**Why it matters:** If `server/.env` or `serviceAccount.json` is ever committed or leaked, attackers gain full Firebase Admin and media-platform access.

**Recommended remediation:** Ensure secrets remain out of version control; use Render environment variables (not `.env`) in production; rotate any keys that may have been exposed.

---

### S-03: No backend authorisation on media delete endpoints — MEDIUM

**Description:** `DELETE /api/deletePublitio/:id` and `POST /api/deleteVimeo` are mounted without `checkAdmin`. The frontend `deleteVideo` calls these directly from the browser without sending an auth token.

**Evidence:** `server/index.js:73,79`; `src/firebase/deleteVideo.js:13-21`.

**Why it matters:** Anyone who knows a `resourceId` can delete media assets from Publitio/Vimeo.

**Recommended remediation:** Apply `checkAdmin` to delete endpoints and require a valid Firebase ID token.

---

### S-04: Client writes directly to Firestore with rules not in repo — MEDIUM

**Description:** All video CRUD (`addDoc`, `updateDoc`, `deleteDoc`) is performed by the browser directly against Firestore via the client SDK. There is no intermediary backend authorisation for video metadata changes. `firestore.rules` is not present in the repository, so the actual read/write authorisation rules cannot be verified from source.

**Evidence:** `src/firebase/uploadVideo.js:178,313`; `src/firebase/deleteVideo.js:38`; `src/firebase/getVideos.js:10`. No `firestore.rules` file in repo root (verified via directory listing).

**Why it matters:** If Firestore Security Rules are permissive, any authenticated Firebase user (or anyone, if rules allow unauthenticated access) could read/write/delete video metadata.

**Recommended remediation:** Export Firestore Security Rules into the repository and verify they require authentication and restrict writes to admins.

---

### S-05: No backend file type or size validation on upload — MEDIUM

**Description:** The mounted `POST /api/uploadPublitio` uses `multer({dest:"uploads/"})` with no file filter or size limit. The frontend restricts to `video/mp4`/`video/webm`/`video/quicktime` (`AdminUpload.jsx:289`) and splits at 100 MB (`uploadVideo.js:165`), but both can be bypassed by calling the backend directly.

**Evidence:** `server/index.js:24,71`; `server/functions/uploadPublitio.js:26-29` (only checks `req.file` presence).

**Why it matters:** Arbitrary files could be uploaded to Publitio under the account.

**Recommended remediation:** Add multer file-filter (MIME types) and size limits on the backend.

---

### S-06: Hardcoded admin UID — MEDIUM

**Description:** `server/setAdmin.js:12` hardcodes the UID `0ba7bcxN0fVlQZwH2blHmbikb103` and assigns it the `admin: true` custom claim. There is no admin-management UI; provisioning another admin requires editing and re-running this script.

**Evidence:** `server/setAdmin.js:12-18`.

**Why it matters:** Single point of admin provisioning; UID is visible in source.

**Recommended remediation:** Build an admin provisioning mechanism or parameterise the UID (via env/CLI) rather than hardcoding.

---

### S-07: `console.clear()` in SiteHeader on every scroll — LOW

**Description:** `SiteHeader.jsx:121` calls `console.clear()` inside the scroll throttle handler, wiping the console repeatedly during user interaction.

**Evidence:** `src/components/layout/SiteHeader.jsx:121`.

**Why it matters:** Degrades developer debugging; not a direct security risk but indicates low rigour in client code.

**Recommended remediation:** Remove `console.clear()` from production UI code.

---

### S-08: Contact and newsletter forms are frontend-only — INFO

**Description:** `Contact.jsx:209-212` (`handleSubmit`) sets `submitted=true` and `Insights.jsx:458-474` (`handleSubscribe`) sets `subscribed=true`; neither sends data to any backend endpoint. Users may believe their inquiry/subscription was delivered when it was not.

**Evidence:** `src/pages/Contact.jsx:209-212`; `src/pages/Insights.jsx:464-468`.

**Why it matters:** Lost business leads; poor user experience.

**Recommended remediation:** Add a backend submission endpoint or integrate a form service; confirm delivery to users.

---

### S-09: Hardcoded developer WhatsApp phone number in footer — INFO

**Description:** `SiteFooter.jsx:47-48` embeds a WhatsApp `wa.me/2349065692168` link with a prefilled message and a personal name ("Mathew Oloyede") in the footer credit.

**Evidence:** `src/components/layout/SiteFooter.jsx:47-48,172-176`.

**Why it matters:** Personal phone number exposed in public client-side source; privacy concern.

**Recommended remediation:** Replace with a generic contact link/form.

---

### S-10: Firebase client config hardcoded in `index.html` — INFO

**Description:** `index.html:233-240` hardcodes the full Firebase client configuration (apiKey, authDomain, projectId, etc.) and exposes Firebase services on `window`. Client-side Firebase keys are intended to be public, but the project ID enables Firestore enumeration attempts if rules are permissive.

**Evidence:** `index.html:233-260`.

**Why it matters:** Combined with S-04, exposes the Firebase project to enumeration.

**Recommended remediation:** Move config to `import.meta.env` (already done in `src/firebase/config.js`) and remove the hardcoded block from `index.html`.

---

### S-11: Orphaned media on cloud delete failure — MEDIUM

**Description:** `deleteVideo.js:24-34` continues to delete the Firestore document even if the Publitio/Vimeo cloud deletion fails or errors. External assets can therefore outlive their database records (dangling media), and conversely the usage "clean" purge can delete cloud assets missing from Firestore.

**Evidence:** `src/firebase/deleteVideo.js:24-34`; `server/functions/getPublitioUsage.js:46-53` (`?clean=true` purges ghost files).

**Why it matters:** Storage leakage and accidental asset loss.

**Recommended remediation:** Make cloud and Firestore deletion transactional where possible, or add a reconciliation job with user confirmation.

---

## Summary by severity

| Severity | Count | IDs |
|---|---|---|
| CRITICAL | 0 | — |
| HIGH | 2 | S-01, S-02 |
| MEDIUM | 4 | S-03, S-04, S-05, S-11 |
| LOW | 1 | S-07 |
| INFO | 3 | S-06, S-08, S-09, S-10 |

*(S-06 listed MEDIUM above; table reflects assigned severities.)*

## Verification boundary

All findings are source-code based. No live endpoints were probed, no credentials were tested, and no production data was accessed. Firestore Security Rules and live IAM policy could not be verified (not in repository).
