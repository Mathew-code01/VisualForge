# Cinematic redesign — status (branch `feat/visualforge-claude-cinematic-redesign`)

Branched from `feat/visualforge-cinematic-motion-refinement` @ `3967997`. `main` and the older design branches were not touched.

## Verification scope (read this first)

This slice was built in an environment with **no browser, no Firestore access and no access to the live site**. What was and was not verified:

| Verified | How |
| --- | --- |
| Build, lint (0 errors), all unit tests | `npm run build / lint / test` |
| Player markup for Vimeo, native video, missing thumbnail, missing source | Server-render smoke test through Vite (12 checks) |
| Previous/Next + related-film logic | 8 unit tests in `tests/projectNavigation.test.js` |
| **Not verified** | Visual appearance at any breakpoint, real Firestore data, real Vimeo playback, touch behaviour, animation performance |

Everything visual below needs a human pass in a real browser before merge.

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

## Not done yet (recommended order)

1. Visual review of the above at 360 / 768 / 1280 / 1920 px.
2. `FilmStrip`: one live preview at a time (poster-only otherwise), true native horizontal scroll on touch.
3. Homepage narrative: scroll-linked continuity between hero → deck → selected work → reel.
4. Work archive: search, category and sort polish.
5. Services / About / Insights / Contact visual alignment; header and footer review.
6. Decide where (if anywhere) WebGL earns its place; add React Three Fiber only for that scene, lazy-loaded.
7. Dead-code removal (finding 9) and `index.html` positioning (finding 3).
