# Testing and Development — VisualForge

**Status:** Read-only audit. No commands with side effects were executed. All workflow claims are taken from `package.json`, `server/package.json`, and source inspection.

---

## 1. Development commands

### Frontend (`package.json`, root)
| Script | Command | Notes |
|---|---|---|
| `dev` | `vite` | Starts Vite dev server on port 5173 (already running per environment). Proxies `/api` to `http://localhost:3000`. |
| `build` | `vite build` | Production build to `dist/`. |
| `lint` | `eslint .` | ESLint over JS/JSX (frontend + `server/**/*.js` override). |
| `preview` | `vite preview` | Local preview of production build. |

### Backend (`server/package.json`)
| Script | Command | Notes |
|---|---|---|
| `start` | `node index.js` | Runs Express on `PORT` (default 3000). Requires `server/.env` (Publitio/Vimeo/Firebase Admin credentials). |
| `test` | `echo "Error: no test specified" && exit 1` | Placeholder — no tests configured. |

### Required environment setup (unverified)
- Frontend: `.env` with `VITE_FIREBASE_*` and `VITE_BACKEND_URL` (present locally, gitignored).
- Backend: `server/.env` with `VIMEO_ACCESS_TOKEN`, `PUBLITIO_API_KEY`, `PUBLITIO_API_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `PORT` (present locally, gitignored).
- Backend Node modules: `server/node_modules/` present locally.
- Admin: `server/setAdmin.js` must be run once (with `serviceAccount.json`) to assign the `admin` claim to the hardcoded UID.

---

## 2. Testing

| Item | Finding |
|---|---|
| Test framework | None found (no Jest, Vitest, Playwright, Cypress, etc. in `package.json` or `server/package.json`). |
| Test files | None found in repository. |
| Test command | `server/package.json` `test` is a placeholder that exits 1. Root `package.json` has no `test` script. |
| Backend test harness | `server/test-audit.js` and `server/test-firebase.js` are informal scripts (not a test suite); they require real credentials and network access to Publitio/Vimeo/Firebase. |
| Verification status | **No automated testing exists.** All behaviour is verified manually via the running dev server. |

---

## 3. Build

- Frontend: `vite build` produces `dist/` (assets, `index.html`, `vite.svg`, `_redirects`). `_redirects` contains `/* /index.html 200` for SPA fallback on static hosts.
- Backend: no build step; `node index.js` runs the ESM source directly (`"type": "module"`).
- No TypeScript compilation step.

---

## 4. Linting / formatting / type checking

| Tool | Config | Scope |
|---|---|---|
| ESLint | `eslint.config.js` (flat config) | `**/*.{js,jsx}` + `server/**/*.js`; ignores `dist`; React hooks + refresh rules; `no-unused-vars` error |
| Prettier | None found | — |
| TypeScript / type checking | None found | Project is JavaScript only (`@types/react` dev deps present but no `tsconfig.json`) |
| CSS linting | None found | — |

---

## 5. Environment requirements

| Requirement | Detail |
|---|---|
| Node.js | Required for backend; `.nvmrc` present (content `2` — ambiguous, verify intended version) |
| npm | Frontend package manager (`package-lock.json` committed) |
| Firebase project | `visualforge-metadata` (client + admin) |
| Publitio account | API key/secret for media hosting |
| Vimeo account | Access token for media hosting |
| Render account (production) | Backend hosting (`visualforge-backend.onrender.com`) |
| Ports | 5173 (frontend dev), 3000 (backend) |

---

## 6. Deployment assumptions (unverified)

- Frontend: static hosting of `dist/` with SPA fallback (`_redirects` suggests Netlify-style or similar). No CI/CD config found in repo.
- Backend: Render (`VITE_BACKEND_URL=https://visualforge-backend.onrender.com`), requiring `server/.env` variables set in Render dashboard.
- No `Dockerfile`, `docker-compose.yml`, `.github/`, `Jenkinsfile`, `Procfile`, or CI config found.
- Deployment process is **UNVERIFIED** — not documented in source.

---

## 7. Operational limitations

| Limitation | Detail |
|---|---|
| No automated tests | Any change is unverified by test suite |
| No type checking | Runtime errors from field-name typos possible |
| No CI/CD | Deployment process not encoded in repository |
| Secrets on disk | `server/.env` and `.env` present locally but gitignored |
| Admin provisioning manual | `setAdmin.js` one-time script with hardcoded UID |
| Backend not confirmed running locally | Vite dev server running; backend (`:3000`) status not verified by audit |
