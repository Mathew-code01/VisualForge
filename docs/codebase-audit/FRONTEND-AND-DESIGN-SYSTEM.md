# Frontend and Design System — VisualForge

**Status:** Read-only audit. All component/page/layout claims verified from source code. No rendering or visual inspection was performed beyond reading source.

---

## 1. Frontend stack summary

| Layer | Technology | Evidence |
|---|---|---|
| Framework | React 18.3.1 | `package.json`, `src/main.jsx` |
| Build tool | Vite 7.1.x | `vite.config.js`, `package.json` |
| Routing | react-router-dom 6.30.1 (`createBrowserRouter`) | `src/main.jsx:30-63` |
| Styling | Plain CSS (no framework) | `src/styles/`, no CSS framework in `package.json` |
| Animations | framer-motion 12.43.0 | `package.json`, page motion variants |
| Icons | lucide-react 0.556.0 + react-icons 5.5.0 | `package.json`, component imports |
| Fonts | Google Fonts: Lora (400/500/600/700), Inter (400/500/600/700) | `index.html:181-195` |
| State | React context (`AuthContext`, `ThemeContext`) + local `useState`/`useMemo` | `src/context/` |
| Data fetching | Native `fetch` / `XMLHttpRequest` (no data library) | `src/firebase/uploadVideo.js`, `useStorageUsage.js` |
| TypeScript | Not used | `.js`/`.jsx` only |

---

## 2. Routing

Defined in `src/main.jsx:30-63` with `createBrowserRouter`, root layout `MainLayout`.

| Route | Page source | Layout |
|---|---|---|
| `/` | `src/pages/Home.jsx` | MainLayout |
| `/services` | `src/pages/Services.jsx` | MainLayout |
| `/work` | `src/pages/Work.jsx` | MainLayout |
| `/work/:id` | `src/pages/WorkDetail.jsx` | MainLayout |
| `/insights` | `src/pages/Insights.jsx` | MainLayout |
| `/about` | `src/pages/About.jsx` | MainLayout |
| `/contact` | `src/pages/Contact.jsx` | MainLayout |
| `/admin-login` | `src/pages/AdminLogin.jsx` | MainLayout (standalone branded page) |
| `/admin-upload` | `src/pages/AdminUpload.jsx` | MainLayout + `ProtectedRouteWrapper` |
| `/admin-videos` | `src/pages/AdminVideos.jsx` | MainLayout + `ProtectedRouteWrapper` |
| `*` | `src/pages/NotFound.jsx` | Standalone (renders its own `SiteHeader`/`SiteFooter`) |

**Not routed / dead:** `ServiceDetail.jsx` (empty, 0 bytes); `Insights.jsx` article links to `/insights/:id` with no route; `App.jsx` (entirely commented-out legacy router).

---

## 3. Page inventory (public)

| Page | Route | Source | Main purpose | Data dependencies |
|---|---|---|---|---|
| Home | `/` | `src/pages/Home.jsx` | Hero video, featured work, services, process, stats, about, CTA | `getVideos()` (Firestore) |
| Services | `/services` | `src/pages/Services.jsx` | Capabilities, method, deliverables, FAQ, CTA | `getVideos()` |
| Work | `/work` | `src/pages/Work.jsx` | Portfolio grid, category filter, video previews | `getVideos()` |
| WorkDetail | `/work/:id` | `src/pages/WorkDetail.jsx` | Single project video player, prev/next, booking | `getVideos()` |
| About | `/about` | `src/pages/About.jsx` | Story, values, stats, philosophy, culture, recognition | `getVideos()` |
| Contact | `/contact` | `src/pages/Contact.jsx` | Contact options, services, form, FAQ, availability | `getVideos()` |
| Insights | `/insights` | `src/pages/Insights.jsx` | Articles, categories, resources, newsletter | `getVideos()` |
| NotFound | `*` | `src/pages/NotFound.jsx` | 404 | None |

**Note:** Every public page except NotFound calls `getVideos()` on mount and uses the first N videos as hero/featured media. No page filters by `status` or `pageVisibility` at query time — filtering is positional/client-side.

---

## 4. Page inventory (admin)

| Page | Route | Source | Protection | Purpose |
|---|---|---|---|---|
| AdminLogin | `/admin-login` | `src/pages/AdminLogin.jsx` | None (public) | Email/password login |
| AdminUpload | `/admin-upload` | `src/pages/AdminUpload.jsx` | `ProtectedRouteWrapper` | Media upload workspace, storage meters, recovery, migration |
| AdminVideos | `/admin-videos` | `src/pages/AdminVideos.jsx` | `ProtectedRouteWrapper` | Video library: list, search, filter, edit metadata, delete |

---

## 5. Layouts and shared shell

- `src/layouts/MainLayout.jsx` — root layout: `Loader` (keyed by pathname, remounts on route change), `ScrollToTop`, `SiteHeader`, `<Outlet />`, `SiteFooter`. Sets `document.body.style.overflow = "hidden"` during load.
- `src/components/layout/SiteHeader.jsx` — public header: logo (light/dark variants), services mega-menu (Strategy/Brand Identity/Communication/Digital Experiences), desktop nav links (Work, About, Insights), "Start a Project" CTA, mobile drawer. Dynamic theme probe (`useHeaderTheme`) reads `[data-theme]` sections on scroll; calls `console.clear()` on scroll.
- `src/components/layout/SiteFooter.jsx` — footer: brand, company links, capability links, email (`hello@bigday.com`), developer WhatsApp link (`wa.me/2349065692168`), socials (Instagram, X/Twitter, LinkedIn — `href="#"`), copyright, "Built by Mathew Oloyede", back-to-top.
- `src/components/layout/MobileMenu.jsx`, `PageTransition.jsx` — exist; usage not traced.

---

## 6. Component inventory (key shared/reusable)

### Layout
- `SiteHeader.jsx`, `SiteFooter.jsx` (layout/)
- `MobileMenu.jsx`, `PageTransition.jsx` (layout/)

### UI primitives
- `Button.jsx`, `Loader.jsx`, `ScrollToTop.jsx`, `SectionLoader.jsx`, `ParticleBackground.jsx`, `SmartVideo.jsx`, `VideoPlayer.jsx`

### Video / media
- `SmartVideo.jsx` — adaptive preview (Vimeo iframe or native video, IntersectionObserver lazy render, play/pause on visibility)
- `VideoPlayer.jsx` — simple `<video controls>` (appears unused; WorkDetail has its own inline `VideoPlayer` function)

### Work / portfolio
- `WorkCard.jsx`, `WorkGrid.jsx`, `WorkPreview.jsx` (components/)
- `work/` subcomponents: `CaseStudyPreview`, `CollaborationSection`, `FeaturedProject`, `FinalCTASection`, `HowWeThink`, `ProjectArchive`, `ProjectMeta`, `WorkFilters`, `WorkHero`

### Home sections
- `home/`: `ClaritySection`, `CraftSection`, `FeaturedWork`, `HomeCTA`, `HomeHero`, `ServicesOverview`, `TrustedBy`

### Services sections
- `services/`: `ServiceCapabilities`, `ServiceCard`, `ServiceCTA`, `ServicesConnection`, `ServicesGrid`, `ServicesHero`, `WhatWeCanBuild`

### About sections
- `about/`: `AboutBelief`, `AboutCTA`, `AboutHero`, `AboutStudio`, `AboutThinking`
- Top-level `AboutPreview.jsx`, `AboutHero.jsx` (possible duplicates with `about/`)

### Contact sections
- `contact/`: `ContactFinalCTA`, `ContactForm`, `ContactHero`, `ContactOptions`, `ContactPhilosophy`, `ContactServices`

### Insights sections
- `insights/`: `InsightCategories`, `insightCTA`, `InsightsFeatured`, `InsightsGrid`, `InsightsHero`

### Admin components
- `admin/`: `AdminNavigation.jsx`, `AdminShared.jsx`

### Route guards
- `ProtectedRoute.jsx`, `ProtectedRouteWrapper.jsx`

---

## 7. Styling architecture

| File | Purpose |
|---|---|
| `src/styles/globals.css` | Global reset/base styles |
| `src/styles/layout.css` | Layout primitives |
| `src/styles/theme.css` | Design tokens (colors, etc.) — open tab in environment |
| `src/styles/components/*.css` | Per-component CSS (one file per component) |
| `src/styles/pages/*.css` | Per-page CSS (one file per page) |
| `src/App.css`, `src/index.css` | Entry-level CSS |

- **No CSS framework** (no Tailwind, no Bootstrap, no styled-components). Custom CSS files only.
- Theme tokens in `theme.css` referenced via CSS variables (e.g. `var(--color-bg-alt)`, `var(--color-secondary-bright)`, `var(--color-primary-deep)`).
- Each page sets `data-theme="dark"` / `data-theme="light"` on sections; header probe adjusts chrome on scroll.

---

## 8. Typography and fonts

- Google Fonts: **Lora** (serif) and **Inter** (sans-serif), weights 400/500/600/700, loaded via `index.html` with `preconnect` to `fonts.googleapis.com` / `fonts.gstatic.com`.
- No local font files found in `src/assets/`.

---

## 9. Images and visual assets

| Location | Contents |
|---|---|
| `src/assets/BIG DAY LOGO-01..04.png` | Logo variants (white/black/stacked) |
| `src/assets/images/` | Backgrounds (`bg1..3.jpg`, `bg_cinematography.jpg`, `bg_colorgrading.jpg`, `bg_editing.jpg`, `bg_motiongraphics.jpg`, `bg_storytelling.jpg`), work thumbnails (`.png` + `.webp` pairs), `video-placeholder.png/.webp` |
| `src/assets/trusted/` | Client trust logos (AFLLUXE, Colored black, ExPet hub, Newkroo, Zibora, Zidex) |
| `src/assets/videos/bg1.mp4` | Background video |
| `public/` | Favicons, OG images, manifest, `vite.svg` |

Image pairs (`.png` + `.webp`) suggest a modernisation pass adding WebP variants.

---

## 10. Responsive behaviour

- `SiteHeader.jsx`: `DESKTOP_BREAKPOINT = 901`; desktop vs mobile (drawer) rendered conditionally (`isDesktop` state via `window.matchMedia`).
- Mobile menu drawer (`bd-mobile`) with body overflow lock.
- `Work.jsx`: masonry grid with `MASONRY_SPANS` variants (`normal/tall/wide`).
- `SmartVideo.jsx`: `IntersectionObserver` with `threshold: 0.45`, `rootMargin: "200px"`; lazy render + play/pause.
- `useReducedMotion()` from framer-motion respected in all pages (motion variants disabled when reduced motion preferred).
- CSS media queries exist in per-component/page CSS files (not fully audited).

---

## 11. Animations

- framer-motion `motion` components with `variants` (`fadeUp`, `stagger`, `staggerItem`), `whileInView`, `viewport: { once: true, margin: "-100px" }`, `useReducedMotion`.
- `EASE = [0.16, 1, 0.3, 1]` custom easing used across Home/Work/About/Contact/Insights/Services.
- `PageTransition.jsx` exists (transition component); usage not traced.
- `useParallax.js`, `useIntersection.js`, `useInView.js` hooks present.

---

## 12. Forms and client-side validation

| Form | Page | Validation | Submission |
|---|---|---|---|
| Contact form | `Contact.jsx` | HTML `required` on name/email/message; `noValidate` on form | `handleSubmit` sets `submitted=true` only — **no backend submission endpoint found** |
| Newsletter | `Insights.jsx` | `required` email input | `handleSubscribe` sets `subscribed=true` only — **no backend endpoint** |
| Admin upload metadata | `AdminUpload.jsx` | Category required (client block before upload) | `uploadVideo()` → Publitio/Vimeo + Firestore |
| Admin login | `AdminLogin.jsx` | HTML required + 5-attempt lockout | Firebase `signInWithEmailAndPassword` |
| Admin edit video | `AdminVideos.jsx` modal | HTML required on select fields | `updateVideoMetadata` → Firestore |

No client-side validation library (e.g. Formik, React Hook Form, Yup). Native HTML validation only.

---

## 13. Frontend state management

- `AuthContext` — auth + `isAdmin` + loading (global).
- `ThemeContext.jsx` — theme state (exists; usage limited).
- Per-page `useState`/`useMemo` for videos, loading, filters, form state.
- No global data store (no Redux/Zustand); each page independently calls `getVideos()`.

---

## 14. API consumption (frontend → backend/external)

| Consumer | Call | Target |
|---|---|---|
| `uploadVideo.uploadToPublitio` | `XMLHttpRequest POST /api/uploadPublitio` | Backend → Publitio |
| `uploadVideo.uploadToVimeo` | `fetch POST /api/uploadVimeo` + TUS `PATCH` | Backend → Vimeo |
| `deleteVideo` | `fetch DELETE /api/deletePublitio/:id` or `POST /api/deleteVimeo` | Backend → Publitio/Vimeo |
| `linkExistingPublitioVideo` / `recoverGhostAsset` | `fetch GET /api/getPublitioDetails/:id` | Backend → Publitio |
| `useStorageUsage` | `fetch GET /api/getPublitioUsage[?clean=true]` + `GET /api/getVimeoUsage` | Backend → Publitio/Vimeo usage |
| `getVideos` / `uploadVideo` writes | Firebase SDK direct to Firestore | Firebase (no backend) |

API base: `import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"`.

---

## 15. Adding a new page (recommended pattern, descriptive)

1. Create `src/pages/NewPage.jsx` following existing page structure (import `getVideos` if video data needed, import page CSS).
2. Add route in `src/main.jsx` router children under `MainLayout`; wrap in `ProtectedRouteWrapper` if admin-only.
3. Add nav link in `SiteHeader.jsx` (desktop/mobile) and/or `SiteFooter.jsx`.
4. Reuse `SmartVideo`, `SectionHeader`, `Badge`, layout components from `src/components/` and `src/styles/components/`.
5. Follow existing CSS variable/theme (`data-theme`) conventions; avoid introducing a CSS framework.

---

## 16. Duplication observations (relevant to frontend)

- `generateThumbnail` implemented twice: `src/utils/processVideo.js:31` and `src/firebase/uploadVideo.js:396`.
- `AdminShared.jsx` and `src/utils/AdminShared.js` duplicate `CATEGORIES`, `WEBSITE_SECTIONS`, `getSectionPositions` (the latter also adds `DEFAULT_VIDEO_META`).
- `AboutHero.jsx` (top-level) and `src/components/about/AboutHero.jsx` may overlap.
- `Header.jsx` / `Footer.jsx` (top-level `components/`) exist alongside `layout/SiteHeader.jsx` / `layout/SiteFooter.jsx` used by `MainLayout`.
- `sortNewestFirst` duplicated in Home, Work, About, Contact, Insights, Services pages.
