# VisualForge Codebase Audit

**Project:** VisualForge (repository `larryk`)
**Live site:** https://bigdayma.com/
**Local dev URL:** http://localhost:5173/
**Audit date:** 2026-12-18
**Auditor:** Kilo (Principal Software Architect / Technical Auditor / Swarm Orchestrator)
**Mode:** Read-only audit — no source files modified, no dependencies installed, no database changes, no commits.

---

## Purpose

This directory contains a comprehensive, evidence-based technical audit of the VisualForge codebase. It is intended to serve as the architectural blueprint for a future website redesign and for any AI coding agent that needs to understand the existing system before implementing changes.

**Nothing in this audit changes the application.** All findings are grounded in source-code inspection and safe, read-only observation. Where a claim could not be confirmed, it is labelled `UNVERIFIED`.

---

## Verification labels used throughout

| Label | Meaning |
|---|---|
| `VERIFIED` | Directly confirmed from source code or a safe, successful observation. |
| `PARTIALLY VERIFIED` | Some evidence exists, but complete behaviour is not confirmed. |
| `UNVERIFIED` | Cannot be confirmed from available evidence. |
| `NOT APPLICABLE` | The feature or technology is not present. |

---

## Documentation index

| # | Document | Purpose |
|---|---|---|
| 1 | `README.md` | This index, project summary, navigation, verification status. |
| 2 | `PROJECT-OVERVIEW.md` | Business purpose, history, capabilities, user journeys. |
| 3 | `TECHNOLOGY-STACK.md` | Verified tech stack, runtime requirements, dependencies. |
| 4 | `REPOSITORY-STRUCTURE.md` | Directory tree, important files, responsibilities. |
| 5 | `ARCHITECTURE.md` | Application architecture, entry points, subsystems, request lifecycle, Mermaid diagrams. |
| 6 | `ROUTES-AND-ENDPOINTS.md` | Public routes, admin routes, API routes, middleware, endpoint details. |
| 7 | `DATABASE-SCHEMA.md` | Tables, columns, constraints, migrations, schema verification status. |
| 8 | `DATABASE-ERD.md` | Mermaid entity-relationship diagram. |
| 9 | `MODELS-AND-RELATIONSHIPS.md` | Models, fields, relationships, important methods. |
| 10 | `AUTHENTICATION-AND-ADMIN.md` | Login, sessions/tokens, middleware, permissions, admin route protection. |
| 11 | `ADMIN-FUNCTIONALITY.md` | Dashboard modules, CRUD operations, content management, uploads. |
| 12 | `MEDIA-AND-STORAGE.md` | Video lifecycle, uploads, storage, thumbnails, public media delivery. |
| 13 | `FRONTEND-AND-DESIGN-SYSTEM.md` | Pages, components, layouts, styling, typography, responsive behaviour, animations, assets. |
| 14 | `FUNCTIONALITY-MAP.md` | User-facing and admin functionality, feature-to-source mapping. |
| 15 | `DEPENDENCY-MAP.md` | How major components depend on one another. |
| 16 | `SECURITY-AUDIT.md` | Security findings with severity, evidence, recommendations. |
| 17 | `CODE-QUALITY-AND-TECHNICAL-DEBT.md` | Code quality, duplication, fragile areas, legacy patterns. |
| 18 | `TESTING-AND-DEVELOPMENT.md` | Dev commands, testing, build, environment requirements, limitations. |
| 19 | `LIVE-SITE-ANALYSIS.md` | Public production website observations. |
| 20 | `LIVE-VS-LOCAL.md` | Production vs local source comparison. |
| 21 | `REDESIGN-IMPLEMENTATION-GUIDE.md` | What to preserve, frontend/backend/db boundaries, regression requirements. |
| 22 | `AGENT-QUICK-START.md` | Concise entry point for future AI coding agents. |

---

## Project summary (at a glance)

VisualForge is a **hybrid web application**:

- **Frontend:** React 18 + Vite 7.1.5, single-page application with React Router DOM. Styled with plain CSS (per-component and per-page CSS files), animations via Framer Motion, icons via Lucide React and React Icons.
- **Backend:** A separate Express (v5.2.1) Node.js server in `server/`, listening on port 3000 locally and deployed to Render (`https://visualforge-backend.onrender.com`). The Vite dev server proxies `/api` to `http://localhost:3000`.
- **Database:** Firebase Firestore (NoSQL), single `videos` collection. Firebase Auth for authentication.
- **Media storage:** Videos are stored externally on **Publitio** (files < 100 MB) or **Vimeo** (files >= 100 MB). Thumbnails are generated client-side (canvas). The backend acts as a proxy for Publitio/Vimeo upload/delete/usage operations; the frontend writes video metadata directly to Firestore.
- **Authentication:** Firebase Auth (email/password). Admin status is a custom Firebase auth claim (`admin: true`) assigned to a hardcoded UID via `server/setAdmin.js`.
- **Deployment:** Frontend build output in `dist/` (Vite). Backend on Render. No CI/CD config, no Laravel, no Composer, no `artisan`.

**This is NOT a Laravel application** despite the folder name `larryk`. There is no `composer.json`, no `artisan`, no `app/`, no `database/`, no `bootstrap/`, no `routes/` at the root level. (See `REPOSITORY-STRUCTURE.md`.)

---

## Repository safety (confirmation)

- Git branch: `main`, working tree clean (no uncommitted changes) at start of audit.
- No application source files modified.
- No dependencies installed or upgraded.
- No database changes executed.
- No commits created.
- Existing Vite dev server left running; not terminated.
- No existing documentation overwritten.
- New documentation created exclusively under `docs/codebase-audit/`.

**Secrets:** `server/.env` and `.env` contain credential values. These are gitignored (`.gitignore` blocks `.env`, `server/.env`, `server/serviceAccount.json`, `*.json` except package files). **No secret values are reproduced in this documentation.** Environment variable names are documented without values.

---

## How to navigate

Start with `AGENT-QUICK-START.md` if you are an AI coding agent needing to make changes. Otherwise read `PROJECT-OVERVIEW.md` and `ARCHITECTURE.md` first, then dive into the domain-specific documents (routes, database, admin, media, frontend) as needed.

If this documentation and the source code ever disagree, **source code is authoritative** and the documentation should be updated.
