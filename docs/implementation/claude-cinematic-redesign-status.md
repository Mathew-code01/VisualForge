# Cinematic redesign — status (branch `feat/visualforge-claude-cinematic-redesign`)

Branched from `feat/visualforge-cinematic-motion-refinement` @ `3967997`. `main` and the older design branches were not touched.

## Verification scope

A headless browser became available in the second session, so pages were screenshotted and inspected, but **never against real Firestore/Vimeo data or on a real phone/GPU**. A QA harness (`qa/`) feeds the real page code synthetic fixtures; screenshots therefore show invented films.

| Verified | How |
| --- | --- |
| Build, lint (0 errors), 26 unit tests | `npm run build / lint / test` |
| Home, Services, About, Work Detail visuals | Playwright screenshots at 1440 and 390 px |
| Hero with film / nothing uploaded / Firestore error / reduced motion | harness scenarios `full`, `empty`, `error`, `--reduced` |
| Layers scene at 0 / 35 / 70 / 100 % scroll | `qa/scroll-shots.py` |
| All 6 admin routes redirect to `/admin-login` when signed out | `qa/admin-guard.py` |
| **Not verified** | Real Vimeo/Publitio playback, real data, Work/Contact/Insights redesigns (not done), touch hardware, GPU/battery cost, server endpoints beyond the existing tests |

## Audit findings (verified in source)

1. **Brand.** The repo name/codename is VisualForge; the client brand in code, assets and the repo's own docs is **Big Day** (`bigdayma.com`). The redesign keeps the Big Day identity.
2. **Contact email domain mismatch.** Defaults use `hello@bigday.com` / `studio@bigday.com` while the site is `bigdayma.com`. Confirm the real mailbox and update it in Admin → Content (`contact.email`, `contact.bookingEmail`) and the hard-coded copies listed in finding 9.
3. **Positioning mismatch.** The deployed site's `<title>`/description still say "Strategy, Design & Visual Storytelling"; this branch's `MainLayout` says "Video Editing & Post-Production". `index.html` still carries the old copy and `theme-color: #ffffff`.
4. **Work Detail bug (fixed).** Previous/Next was computed from `[target, ...others]`, so `findIndex` was always 0: "Previous" could never appear.
5. **Work Detail leak (fixed).** Public specs showed the hosting provider ("VIMEO"/"PUBLITIO") as "Format".
6. **Hard-coded `mailto:studio@bigday.com` (fixed on Work Detail)** — now uses admin-editable `contact.bookingEmail`.
7. **`FilmStrip` (not yet fixed).** Every cell mounts its own autoplaying `SmartVideo`, so several films can play at once. The track moves by transform only; the "touch-scrollable" comment is not true of the implementation.
8. **`AmbientDepthCanvas` (fixed).** Ran a permanent rAF loop even when off-screen or in a hidden tab.
9. **Dead code.** ~55 components under `src/components/**` appear unreferenced (old About/Contact/Services/Home/Work section components, `Hero`, `ParticleBackground`, `Loader`, …) plus `src/App.jsx` (entirely commented out; routing lives in `main.jsx`). Confirm against the real module graph, then delete with their CSS. Some of the dead files still hold the hard-coded emails.
10. **Lockfile.** `package-lock.json` pins 201 `resolved` URLs to `registry.npmmirror.com`. `npm ci` fails on any machine that cannot reach that mirror. Regenerating the lockfile against `registry.npmjs.org` is recommended; it was deliberately not changed here.
11. **Media placements.** Six slots exist (`homeHero`, `homeShowcase`, `homeSecondary`, `servicesHero`, `aboutFeature`, `contactFeature`). `homeSecondary` is configurable in Admin but nothing on the public site consumes it.
12. No Three.js / WebGL in the project. The existing "3D" is CSS 3D via framer-motion.

## Changed in this slice

- `src/pages/WorkDetail.jsx` — rebuilt as a film theatre: one global header only, breadcrumb back link with archive position (`03 / 11`), large 16:9 screen sized so the whole film fits above the fold, slate (title, story, tags, details), "Next film" card + previous link, related films with real posters, ←/→ keyboard navigation (ignored while typing or when the native video has focus).
- `src/components/work/FilmPlayer.jsx` — Vimeo iframe or native `<video controls>`. Poster + loader sit in a non-blocking veil so the provider's controls are always reachable. No fake play overlay. Error state offers "Watch on Vimeo".
- `src/utils/projectNavigation.js` — pure archive position (looping) and related-film ranking (category, shared tags, recency).
- `src/styles/pages/workdetail.css` — full rewrite on existing tokens, with `prefers-reduced-motion` support (the old file had none).
- `src/components/motion/AmbientDepthCanvas.jsx` — animation loop now runs only while on-screen and the tab is visible.

## Second session — changed

- `firebase/config.js`, `context/AuthContext.jsx`: Auth/Storage init can no longer blank the site; admin loading is bounded (8 s) and fails closed; removed fixed 400 ms delay; inactivity timer now sees touch/scroll.
- Home: new `HeroScreen` (film shown at full brightness in a framed window; designed empty/error fallbacks), native-scroll `FilmStrip` with one live preview at a time (was 11 simultaneous videos), `LayerScene` (scroll-driven CSS-3D exploded stack of the services over a real film frame; static on phones/reduced motion), `ProcessTimeline`, `ClosingFan`.
- `PageHero` shared by Services, About, Insights: the page's film beside a compact heading (was a giant headline over empty black).
- No new dependencies. Three.js/GSAP were evaluated and not needed: CSS 3D + Motion `useScroll` delivers the depth with no WebGL cost.

## Still not done (honest list)

1. Work archive search/filter/sort redesign and Work hero; Contact page redesign; Insights article layout; footer/header redesign beyond the existing.
2. Admin UI redesign (route protection verified, visuals untouched).
3. Server/endpoint security review beyond the existing tests; Firestore rules review.
4. Dead code removal (~55 unreferenced components, `App.jsx`) and old `cinema-hero` CSS.
5. Self-hosting Poppins (currently Google Fonts), `index.html` positioning copy, lockfile registry URLs, email-domain confirmation.
6. Real-device performance pass for the layers scene and hero tilt.


## Third session — media, portrait support, admin publishing

- Orientation model (`utils/orientation.js`): every film frame (hero, reel, Selected grid, deck, Work, Work Detail, Contact) now uses the film's true shape; 8 of the 13 delivered films are 1080×1920.
- Upload pipeline: posters are real-shape JPEGs from a chosen frame (were 160×90 PNGs squashed to 16:9 from frame 0); Vimeo uploads are chunked and resumable (were one request); retry path persists the new fields.
- Admin upload: library prefill from filename (`data/projectLibrary.js`), client, format, Publishing (Published/Draft), explicit "Show on" (Work ticked by default), poster-frame slider, route hint, pre-publish checklist, duplicate hold.
- Work archive: PageHero, format filter, Widescreen / Vertical grids. Work Detail: vertical films get a side-by-side theatre; per-project accent colour.
- Contact: PageHero, emails from admin content (not hard-coded).
- `scripts/preview-visualforge.ps1` + dev-only build badge.
- Fixed a stylesheet with an unclosed `@media` that silently dropped rules; `tests/css.test.js` guards all stylesheets.

### Still not done
Services per-service visual identities; About/Insights redesign beyond the shared hero; footer/header redesign; admin visual redesign and a section-manager (create/reorder sections) — only the upload workflow was reworked; editing orientation/accent in Admin → Videos; SVG logo swap (SVGs are uncropped artboards); OG image text still reads Strategy/Design/Communication/Storytelling; real-service upload verification; real-device performance.
