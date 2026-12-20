# Project Overview — VisualForge

**Status:** Read-only audit. All statements grounded in source-code evidence unless labelled otherwise.

---

## 1. Business purpose

VisualForge (live at https://bigdayma.com/, repository named `larryk`) is the public website and administration platform for **Big Day**, a studio/editor offering strategy, design, communication, and visual storytelling services — centred on video editing and motion content.

The website exists to:
- Present the editor/studio's professional identity and capabilities.
- Help prospective clients evaluate the work and decide whether to hire.
- Let visitors browse categories of video work and watch professional video samples.
- Provide individual shareable portfolio/video links so clients can view work without the editor manually sending large files.
- Provide a contact path for new business.
- Provide an authenticated admin dashboard for the owner to manage portfolio/video content.

---

## 2. Project history (from source evidence)

- Original application developed manually by the owner around 2023.
- Redesigned/updated around 2025 or early 2026 (exact date uncertain; not verifiable from source).
- The frontend repository shows recent Vite-based React development (Vite 7.1.5, React 18) with component/page CSS and Framer Motion, indicating a modernised frontend layer over an older foundation.
- `src/App.jsx` contains only commented-out legacy routing code (an older `react-router-dom` `<Routes>` setup referencing a now-absent `/portfolio` route). The live router is defined in `src/main.jsx` using `createBrowserRouter`. This is evidence of a frontend rewrite/migration in progress.
- Git history (most recent commits) shows iterative frontend polish: footer responsiveness, logo blur reduction, logo image-size reduction, OG image size reduction, favicon/OG image additions.

---

## 3. Website capabilities (verified from source)

### Public website
| Capability | Evidence |
|---|---|
| Homepage with hero video, featured work, services, process, about, stats, CTA | `src/pages/Home.jsx`, route `/` |
| Services page (capabilities, method, deliverables, FAQ, CTA) | `src/pages/Services.jsx`, route `/services` |
| Work / portfolio index with category filtering, masonry grid, video previews | `src/pages/Work.jsx`, route `/work` |
| Individual portfolio detail page with video player, previous/next navigation, booking mailto | `src/pages/WorkDetail.jsx`, route `/work/:id` |
| About page (story, values, stats, philosophy, thinking, culture, recognition, CTA) | `src/pages/About.jsx`, route `/about` |
| Contact page (contact options, services, form, FAQ, availability, CTA) | `src/pages/Contact.jsx`, route `/contact` |
| Insights / blog (articles, categories, resources, newsletter) | `src/pages/Insights.jsx`, route `/insights` |
| Article detail links | `Insights.jsx` links to `/insights/:id` but **no route exists** for these (falls to `NotFound`) |
| 404 page | `src/pages/NotFound.jsx`, route `*` |
| Responsive header (desktop mega-menu + mobile drawer), footer | `src/components/layout/SiteHeader.jsx`, `SiteFooter.jsx` |
| Video playback: Vimeo embed iframe or native `<video>` for MP4 | `src/components/SmartVideo.jsx`, `WorkDetail.jsx` `VideoPlayer` |
| Shareable portfolio links (each work item has `/work/:id`) | `Work.jsx` `ProjectCard` links to `/work/${project.id}` |
| Contact form (frontend-only; submit sets `submitted=true`, no backend endpoint) | `Contact.jsx` `handleSubmit` |
| Newsletter subscription (frontend-only; no backend endpoint) | `Insights.jsx` `handleSubscribe` |

### Administration dashboard
| Capability | Evidence |
|---|---|
| Admin login (email/password via Firebase Auth) | `src/pages/AdminLogin.jsx`, route `/admin-login` |
| Admin route protection (`isAdmin` claim, 15-min inactivity logout) | `src/components/ProtectedRouteWrapper.jsx`, `src/context/AuthContext.jsx` |
| Media upload (drag-drop / file input, mp4/webm/quicktime) | `src/pages/AdminUpload.jsx`, route `/admin-upload` |
| Video library (list, search, category filter, edit metadata, delete, open source) | `src/pages/AdminVideos.jsx`, route `/admin-videos` |
| Admin navigation: Overview, Upload Media, Video Library | `src/components/admin/AdminNavigation.jsx` |
| Storage usage meters (Publitio MB, Vimeo GB) + deep audit / ghost-purge | `src/firebase/useStorageUsage.js`, backend `/api/getPublitioUsage`, `/api/getVimeoUsage` |
| Asset recovery (relink orphaned Publitio video by ID) | `uploadVideo.linkExistingPublitioVideo`, `recoverGhostAsset` |
| Database migration utility (backfill schema fields on existing videos) | `src/firebase/migrateVideos.js` |
| Publish/draft/archived status per video | `videoSchema.js` `status`, `AdminVideos.jsx` status select |
| Per-video page visibility (home, services, work, about, insights, contact) | `videoSchema.js` `pageVisibility` |
| Per-video placement (section + position), featured flag, display order, tags | `videoSchema.js` |

### What the admin does NOT appear to support (no evidence in source)
- User/administrator creation beyond the single hardcoded admin UID (`setAdmin.js`)
- Separate settings/configuration page
- Service or content (non-video) management — services data is hardcoded in components
- Image upload (only video files accepted: `video/mp4`, `video/webm`, `video/quicktime`)
- Content scheduling, comments, or e-commerce

---

## 4. Main user journeys

**Prospective client (public):**
1. Lands on `/`; sees hero video, featured work, services, trust logos.
2. Navigates to `/work`; browses the portfolio grid, filters by category.
3. Clicks a project card → `/work/:id`; watches the video (Vimeo embed or MP4), reads specs, navigates to previous/next project, or clicks "Start a Project" (mailto).
4. Optionally visits `/services`, `/about`, `/contact`, `/insights`.
5. Submits the contact form (frontend confirmation only; no backend submission endpoint identified).

**Administrator:**
1. Visits `/admin-login`; authenticates with email/password via Firebase Auth.
2. `AuthContext` verifies the `admin` custom claim; redirects non-admins to login.
3. Enters dashboard (`/admin-upload` or `/admin-videos`).
4. Uploads video files; client generates thumbnail + metadata; file uploaded to Publitio (<100MB) or Vimeo (>=100MB) via backend; metadata written to Firestore `videos` collection.
5. Manages library: edits metadata, sets status (active/draft/archived), page visibility, placement, featured/order, deletes assets (cloud + Firestore).

---

## 5. Public vs admin functionality summary

| Area | Public | Admin |
|---|---|---|
| Homepage | Yes | No |
| Services | Yes | No |
| Work portfolio | Yes | No |
| Work detail | Yes | No |
| About / Contact / Insights | Yes | No |
| Video playback | Yes (Vimeo/MP4) | Yes (preview in library modal) |
| Contact form | Yes (frontend only) | No |
| Admin login | Entry point | Yes |
| Upload media | No | Yes |
| Video library management | No | Yes |
| Storage audit / usage | No | Yes |
