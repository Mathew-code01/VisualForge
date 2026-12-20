# Authentication and Admin — VisualForge

**Status:** Read-only audit. All authentication/authorisation claims verified from source code (`src/context/AuthContext.jsx`, `src/pages/AdminLogin.jsx`, `server/middleware/auth.js`, `server/setAdmin.js`, `src/firebase/config.js`). No authentication was attempted against the live site.

---

## 1. Authentication mechanism

**Firebase Authentication** (email/password), client-side via the Firebase JS SDK (`firebase` ^12.6.0).

- Client config: `src/firebase/config.js` initialises `auth`, `db` (Firestore), `storage` from `import.meta.env.VITE_FIREBASE_*` variables.
- `index.html` additionally hardcodes a Firebase client config and exposes `window.firebaseAuth`, `window.firebaseSignIn`, `window.firebaseOnAuthStateChanged`, `window.db`, `window.storage` globally (`index.html:213-260`).
- No OAuth/social providers, no magic links, no phone auth found in source.

---

## 2. Login flow (admin)

**Page:** `/admin-login` → `src/pages/AdminLogin.jsx`

1. User reaches `/admin-login` directly (public route, no auth gate to reach it).
2. Two-stage UI: "gate" view (brand panel + "Continue Authentication") → "form" view (email + password).
3. On submit (`handleLogin`, `AdminLogin.jsx:93-129`):
   - `signInWithEmailAndPassword(auth, sanitizedEmail, password)`
   - `credential.user.getIdTokenResult(true)`
   - Checks `tokenResult.claims.admin === true`
   - If admin → `setStatus("granted")`, then after 850ms `navigate("/admin-upload")`
   - If not admin → `auth.signOut()`, error "This account does not have admin access."
4. Failed attempts counted; at 5 failures → "locked" view that auto-redirects to `/` after a 6-second countdown.
5. "Forgot password" → `sendPasswordResetEmail(auth, email)`.

### Session handling

- `src/context/AuthContext.jsx`:
  - `onAuthStateChanged(auth, …)` sets `user`, `isAdmin` (from `currentUser.getIdTokenResult(true).claims.admin`), `loading`.
  - 15-minute inactivity auto-logout for admins: `mousemove` and `keypress` listeners reset a timer; on expiry, `alert` + `signOut` + redirect to `/admin-login`.
  - `logout()` signs out and hard-redirects to `/admin-login`.
- `src/context/useAuth.js` — safe hook wrapper returning `{ user, isAdmin, loading }`.

---

## 3. Authorisation and admin route protection

**Client-side protection:**
- `src/components/ProtectedRouteWrapper.jsx` — used on `/admin-upload` and `/admin-videos`:
  - `loading` → shows a "Verifying_Identity" pulse view
  - `!isAdmin` → `Navigate to="/admin-login" replace`
  - else → render children
- `src/components/ProtectedRoute.jsx` — simpler variant (`if (!isAdmin) Navigate to login`); defined but not used in the router.

**Backend-side protection:**
- `server/middleware/auth.js` — `checkAdmin` middleware:
  - Reads `Authorization: Bearer <token>`
  - `admin.auth().verifyIdToken(token)`
  - Requires `decodedToken.admin === true`; else 403
  - On failure → 401
- **Gap:** `checkAdmin` is imported and used in `server/routes/upload.js` (`router.post("/uploadPublitio", checkAdmin, uploadPublitio)`), but that router is **never mounted** in `server/index.js`. The mounted `POST /api/uploadPublitio` in `index.js:71` has **no auth middleware**. See `SECURITY-AUDIT.md`.

### Admin provisioning

- `server/setAdmin.js` — one-time script that calls `admin.auth().setCustomUserClaims(uid, { admin: true })` on a **hardcoded UID** (`0ba7bcxN0fVlQZwH2blHmbikb103`) using `server/serviceAccount.json`. There is no admin-user management UI; adding another admin requires re-running this script with a different UID.

---

## 4. Admin routes and protection matrix

| Route | Page | Protection | Auth required? | Middleware |
|---|---|---|---|---|
| `/admin-login` | `AdminLogin.jsx` | None (public) | No | — |
| `/admin-upload` | `AdminUpload.jsx` | `ProtectedRouteWrapper` | Yes (`isAdmin`) | Client-side only |
| `/admin-videos` | `AdminVideos.jsx` | `ProtectedRouteWrapper` | Yes (`isAdmin`) | Client-side only |
| `POST /api/uploadPublitio` | `server/functions/uploadPublitio.js` | **None on mounted route** | No (gap) | `multer.single("file")` only |
| `DELETE/POST /api/deletePublitio`, `/api/deleteVimeo`, `/api/uploadVimeo` | server functions | None | No | — |

---

## 5. Admin navigation

`src/components/admin/AdminNavigation.jsx` — three links:
- Overview → `/admin-upload`
- Upload Media → `/admin-upload`
- Video Library → `/admin-videos`

There is no separate dashboard/overview page; "Overview" points to the same upload page.

---

## 6. Session/token summary

| Component | Detail |
|---|---|
| Identity provider | Firebase Auth |
| Credentials | Email + password |
| Token type | Firebase ID token (JWT) |
| Admin signal | Custom claim `admin: true` |
| Token verification (frontend) | `getIdTokenResult(true)` in `AuthContext` and `AdminLogin` |
| Token verification (backend) | `admin.auth().verifyIdToken` in `checkAdmin` (declared, not mounted on upload route) |
| Session duration | Firebase default; 15-min inactivity auto-logout enforced client-side |
| Logout | `signOut(auth)` + redirect to `/admin-login` |
| Password reset | `sendPasswordResetEmail` (Firebase) |

---

## 7. Known operational limitations (from source)

- Single hardcoded admin UID; no admin creation/management UI.
- Client-side route protection only — the backend upload endpoint is not actually protected in the mounted code (gap).
- Firestore Security Rules not present in repo; client writes directly to Firestore, so data integrity depends on console-configured rules (UNVERIFIED).
- No "remember me" or remember-token handling beyond Firebase default persistence.
- No admin audit log of who uploaded/edited/deleted what (beyond `uploaderId: "ADMIN"` hardcoded string).
