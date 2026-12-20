# Code Quality and Technical Debt — VisualForge

**Status:** Read-only audit. Observations are based on static source inspection only. No code was executed (other than read-only file listing) and no refactoring was performed.

---

## 1. Duplicated code and logic

| Duplication | Location(s) | Impact |
|---|---|---|
| `generateThumbnail` (160×90 canvas at 0.1s) | `src/utils/processVideo.js:31-59` and `src/firebase/uploadVideo.js:396-415` | Two implementations of the same client-side thumbnail logic; changes must be made in two places. |
| `CATEGORIES`, `WEBSITE_SECTIONS`, `getSectionPositions` | `src/components/admin/AdminShared.jsx` and `src/utils/AdminShared.js` | Duplicate constant modules; `AdminShared.js` is not imported anywhere (appears dead). |
| `sortNewestFirst` | `Home.jsx:78`, `Work.jsx:67`, `About.jsx:113`, `Contact.jsx:100`, `Insights.jsx:115`, `Services.jsx:138` | Same comparator repeated in 6 pages; no shared utility. |
| `SmartVideo` Vimeo iframe URL construction | `SmartVideo.jsx:86` and `WorkDetail.jsx:52` (inline `VideoPlayer`) | Slightly different Vimeo embed params; playback behaviour inconsistent between preview and detail. |
| `DEFAULT_VIDEO_CONTROL` vs `DEFAULT_VIDEO_META` | `src/firebase/videoSchema.js` vs `src/utils/AdminShared.js` | Near-identical default schema objects with different field sets (e.g. `pageVisibility` missing `contact` in `DEFAULT_VIDEO_META`). |

---

## 2. Dead / empty / commented-out code

| Item | Location | Observation |
|---|---|---|
| Legacy router | `src/App.jsx` | Entirely commented-out `<Routes>` setup referencing removed `/portfolio` route; not used (router lives in `main.jsx`). |
| Empty data files | `src/data/navigation.js`, `services.js`, `capabilities.js`, `process.js`, `projects.js`, `testimonials.js`, `socials.js` | All 0 bytes. Components hardcode their data instead. |
| Empty page | `src/pages/ServiceDetail.jsx` | 0 bytes; not referenced in router. |
| Unused route guard | `src/components/ProtectedRoute.jsx` | Defined but not imported in `main.jsx`; `ProtectedRouteWrapper` is used instead. |
| Unmounted admin router | `server/routes/upload.js` | Defines `checkAdmin`-protected upload route but is never imported in `server/index.js`. |
| Unused backend middleware | `checkAdmin` | Declared in `middleware/auth.js`; not applied to any mounted route. |
| Unused Firebase Storage | `src/firebase/config.js:29` | `storage` initialised and exported but no upload/download to Firebase Storage found; media goes to Publitio/Vimeo. |
| Duplicate top-level components | `src/components/Header.jsx`, `Footer.jsx`, `AboutHero.jsx`, `AboutPreview.jsx` | Exist alongside `layout/SiteHeader.jsx`, `SiteFooter.jsx`, `components/about/AboutHero.jsx`; usage unclear, possible duplicates. |

---

## 3. Fragile areas

| Area | Why fragile | Source |
|---|---|---|
| Backend upload authorisation | `checkAdmin` not applied to mounted `POST /api/uploadPublitio` | `server/index.js:71` |
| Firestore writes unauthenticated at API layer | Client writes directly to Firestore; rules not in repo | `src/firebase/uploadVideo.js` |
| Positional hero/featured selection | Public pages pick videos by array index (`ordered[0]`, `ordered[1]`, …) with no `featured` filter at query level | `Home.jsx:118-123`, `Work.jsx:149-151`, etc. |
| Vimeo TUS single-request upload | Entire file sent in one `PATCH` (`Upload-Offset: 0`); no chunking/resume handling on client | `uploadVideo.js:371-391` |
| Cloud delete failure doesn't block metadata delete | Orphaned external assets possible | `src/firebase/deleteVideo.js:24-34` |
| `console.clear()` in scroll handler | Wipes console on every scroll tick in `SiteHeader` | `SiteHeader.jsx:121` |
| `index.html` hardcodes Firebase config | Duplicates config already in `src/firebase/config.js` via env vars | `index.html:233-240` |
| Category list source of truth split | `data/categories.js` is a comment; real list in `AdminShared.jsx` | `src/data/categories.js`, `AdminShared.jsx:14-22` |

---

## 4. Legacy patterns

| Pattern | Location |
|---|---|
| Commented-out legacy router | `src/App.jsx` |
| Hardcoded content in components instead of data files | `Services.jsx` (`CAPABILITIES`, `METHOD_STEPS`, …), `Home.jsx` (`SERVICES`, `PROCESS_STEPS`, `STATS`, `WHY_POINTS`), `Contact.jsx`, `Insights.jsx` |
| Global Firebase exposure on `window` | `index.html:249-259` |
| `XMLHttpRequest` for Publitio upload, `fetch` for Vimeo | `uploadVideo.js:253`, `uploadVideo.js:283` |
| Inline styles object in `ProtectedRouteWrapper` | `ProtectedRouteWrapper.jsx:9-53` |
| No TypeScript; plain JS/JSX | Throughout |

---

## 5. Maintainability risks

- **No tests** — no test framework, no test files found (see `TESTING-AND-DEVELOPMENT.md`). Refactoring has no safety net.
- **No linting of CSS** — ESLint covers JS/JSX only (`eslint.config.js:10`).
- **Hardcoded strings** — email (`studio@bigday.com`, `hello@bigday.com`), WhatsApp number, admin UID, Publitio endpoint path `jaqgrAZT` hardcoded in `uploadPublitio.js:11`.
- **Inconsistent error handling** — admin delete swallows cloud errors (`deleteVideo.js:24-34`); upload errors surface to UI inconsistently.
- **No type safety** — Firestore documents are schemaless; typos in field names create silent bugs (e.g. `websiteSection` vs `section`).
- **Build artifacts committed** — `dist/` present in working tree (though gitignored).

---

## 6. Positive observations (strengths to preserve)

- Clear separation of upload platform logic (Publitio <100 MB, Vimeo >=100 MB) in `uploadVideo.js`.
- Client-side thumbnail + metadata extraction before upload improves perceived performance.
- Storage usage meters + ghost-purge audit (`useStorageUsage`, `getPublitioUsage?clean=true`) show operational awareness of external storage limits.
- `migrateVideos.js` provides a mechanism to backfill schema defaults on existing Firestore docs.
- `ProtectedRouteWrapper` + `AuthContext` centralise admin auth state.
- Framer Motion `useReducedMotion` respected throughout for accessibility.
