# Technology Stack — VisualForge

**Status:** Read-only audit. Versions taken from `package.json`, `server/package.json`, `package-lock.json`, and `server/package-lock.json`. No packages were installed or upgraded.

---

## 1. Verified stack at a glance

| Layer | Technology | Version | Evidence |
|---|---|---|---|
| Frontend framework | React | ^18.3.1 | `package.json` |
| Frontend build / dev server | Vite | ^7.1.2 (reported running 7.1.5) | `package.json`, dev server output |
| Frontend plugin | @vitejs/plugin-react | ^5.0.0 | `package.json` |
| Routing | react-router-dom | ^6.30.1 | `package.json`, `src/main.jsx` |
| Styling | Plain CSS (per-component / per-page files) | — | `src/styles/`, no CSS framework in `package.json` |
| Fonts | Google Fonts (Lora, Inter) | — | `index.html` |
| Animations | framer-motion | ^12.43.0 | `package.json` |
| Icons (primary) | lucide-react | ^0.556.0 | `package.json` |
| Icons (secondary) | react-icons | ^5.5.0 | `package.json` |
| HTTP client | axios | ^1.13.2 | `server/package.json` |
| Backend framework | Express | ^5.2.1 | `server/package.json`, `server/index.js` |
| Backend runtime | Node.js (ES modules) | — | `server/package.json` `"type":"module"`, `.nvmrc` |
| Auth / DB / Storage | Firebase (client SDK) | ^12.6.0 | `package.json`, `src/firebase/config.js` |
| Firebase Admin SDK | firebase-admin | ^13.6.0 | `server/package.json`, `server/firebaseAdmin.js` |
| File upload handling | multer | ^2.0.2 | `server/package.json`, `server/index.js` |
| External HTTP (backend) | node-fetch | ^3.3.2 | `server/package.json` |
| Multipart form (backend) | form-data | ^4.0.5 | `server/package.json` |
| Crypto | crypto-js | ^4.2.0 | `package.json` + `server/package.json` |
| Environment loading | dotenv | ^17.2.3 | `server/package.json` |
| CORS | cors | ^2.8.5 | `server/package.json` |
| ESLint | eslint | ^9.33.0 | `package.json` |
| Package manager | npm (package-lock.json present) | — | `package-lock.json` |
| Database | Firebase Firestore (NoSQL) | — | `src/firebase/config.js`, `src/firebase/uploadVideo.js` |
| Media storage (external) | Publitio, Vimeo | — | `server/functions/uploadPublitio.js`, `uploadVimeo.js` |
| Backend hosting | Render | — | `.env` `VITE_BACKEND_URL=https://visualforge-backend.onrender.com` |

---

## 2. Frontend dependencies (from package.json)

### Production dependencies
| Package | Version | Purpose | Actively used? |
|---|---|---|---|
| react | ^18.3.1 | UI framework | Yes — all pages/components |
| react-dom | ^18.3.1 | React DOM renderer | Yes — `src/main.jsx` |
| react-router-dom | ^6.30.1 | Client-side routing | Yes — `src/main.jsx` router config |
| framer-motion | ^12.43.0 | Animations | Yes — page/section motion variants |
| lucide-react | ^0.556.0 | Icon library | Yes — widespread |
| react-icons | ^5.5.0 | Secondary icons (Fi, Fa, Md) | Yes — WorkDetail, NotFound, Footer |
| crypto-js | ^4.2.0 | Cryptographic utilities | Declared; usage not traced in frontend |
| firebase | ^12.6.0 | Auth, Firestore, Storage client SDK | Yes — `src/firebase/*`, `index.html` global init |

### Dev dependencies
| Package | Version | Purpose |
|---|---|---|
| vite | ^7.1.2 | Build tool / dev server |
| @vitejs/plugin-react | ^5.0.0 | Vite React plugin |
| eslint | ^9.33.0 | Linter |
| @eslint/js | ^9.33.0 | ESLint JS config |
| eslint-plugin-react-hooks | ^5.2.0 | React hooks lint rules |
| eslint-plugin-react-refresh | ^0.4.20 | Vite refresh lint rules |
| globals | ^16.3.0 | Global variable config |
| @types/react | ^19.1.10 | React types |
| @types/react-dom | ^19.1.7 | React DOM types |

**Note:** No CSS framework (Tailwind, Bootstrap, etc.), no UI component library, no TypeScript, no state-management library (React context only), no form library, no data-fetching library (raw `fetch`/`XMLHttpRequest`), no testing framework.

---

## 3. Backend dependencies (from server/package.json)

| Package | Version | Purpose | Actively used? |
|---|---|---|---|
| express | ^5.2.1 | HTTP server / routing | Yes — `server/index.js` |
| cors | ^2.8.5 | CORS middleware | Yes — `app.use(cors())` |
| multer | ^2.0.2 | Multipart file upload (temp storage) | Yes — `app.post("/api/uploadPublitio")` |
| firebase-admin | ^13.6.0 | Firebase Admin SDK (auth token verify, Firestore) | Yes — `server/firebaseAdmin.js`, `middleware/auth.js` |
| axios | ^1.13.2 | HTTP client to Publitio | Yes — `uploadPublitio.js` |
| node-fetch | ^3.3.2 | HTTP client to Vimeo/Publitio | Yes — Vimeo functions, usage functions |
| form-data | ^4.0.5 | Multipart form for Publitio upload | Yes — `uploadPublitio.js` |
| crypto-js | ^4.2.0 | Cryptography | Declared; native `crypto` used instead in functions |
| dotenv | ^17.2.3 | Load server/.env | Yes — `server/index.js` |
| fs | ^0.0.1-security | Filesystem shim | Declared; native `fs` used in uploadPublitio |

---

## 4. External service integrations

| Service | Purpose | Configuration |
|---|---|---|
| Firebase Auth | Email/password authentication, custom `admin` claim | `src/firebase/config.js`, `AuthContext.jsx` |
| Firebase Firestore | Video metadata (`videos` collection) | `src/firebase/config.js` |
| Firebase Storage | Declared/initialized (`getStorage`) but media actually stored on Publitio/Vimeo | `src/firebase/config.js` |
| Publitio | Video hosting/CDN for files < 100 MB | `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET` (server/.env) |
| Vimeo | Video hosting for files >= 100 MB (TUS upload) | `VIMEO_ACCESS_TOKEN` (server/.env) |
| Render | Backend hosting | `VITE_BACKEND_URL` (`.env`) |
| Google Fonts | Lora, Inter webfonts | `index.html` |

---

## 5. Runtime requirements

| Requirement | Detail |
|---|---|
| Node.js | Required for backend (`server/`). `.nvmrc` present (value `2` — ambiguous, verify). |
| npm | Frontend package manager (`package-lock.json` present). |
| Firebase project | `visualforge-metadata` (client config in `index.html` and `.env`). |
| Backend env vars | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `VIMEO_ACCESS_TOKEN`, `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET`, `PORT` (server/.env). |
| Frontend env vars | `VITE_FIREBASE_*`, `VITE_BACKEND_URL` (`.env`). |
| Ports | Frontend dev: 5173 (Vite). Backend: 3000 (Express). Vite proxies `/api` → `http://localhost:3000`. |

---

## 6. What is NOT present (NOT APPLICABLE)

| Item | Status |
|---|---|
| Laravel / PHP (`composer.json`, `artisan`, `app/`, `bootstrap/`, `database/`) | NOT APPLICABLE |
| TypeScript | NOT APPLICABLE |
| Tailwind CSS / any CSS framework | NOT APPLICABLE |
| UI component library (MUI, Chakra, etc.) | NOT APPLICABLE |
| Testing framework | NOT APPLICABLE |
| State management library (Redux, Zustand, etc.) | NOT APPLICABLE |
| CI/CD configuration | NOT APPLICABLE |
| Firestore security rules file (`firestore.rules`) | NOT APPLICABLE (rules managed in Firebase console, not in repo) |
| Queue / background job system | NOT APPLICABLE |
| GraphQL | NOT APPLICABLE |
