# VisualForge — Cinematic Motion Refinement

## Branch

- Feature branch: `feat/visualforge-cinematic-motion-refinement`
- Parent implementation: `feat/visualforge-complete-rebuild`
- Main remains separate and is not modified by this refinement.

## Changes

### Scroll-led spatial film deck

- Reworked `src/components/motion/SpatialShowcase.jsx` to bind the deck's pitch, bank, vertical travel and scale to its own scroll progress.
- Added spring smoothing to the scroll-linked motion so the deck responds continuously as the visitor enters, passes through and leaves the section.
- Kept arrow controls and keyboard navigation.
- Added a live `SmartVideo` preview for the centred film; surrounding cards remain poster-based to avoid autoplaying multiple large videos.
- Added a clear scroll cue and stronger active-film hierarchy.
- Preserved the reduced-motion path.

### Film-strip movement

- Increased the vertical-scroll-driven horizontal travel in `FilmStrip.jsx`.
- Added spring smoothing while preserving horizontal touch scrolling and reduced-motion behaviour.

### Public-page media assignments

- Services hero now consumes the admin-managed `servicesHero` placement.
- About featured-work panel now plays the assigned media through `SmartVideo` rather than rendering only a static poster.
- Contact hero now consumes the admin-managed `contactFeature` placement.
- Existing homepage `homeHero`, `homeShowcase` and Work archive data flows remain in place.

### Visual refinement layer

Added `src/styles/cinematic-refinement.css` and loaded it globally. It refines:
- Full-bleed hero typography and cinematic contrast.
- The spatial deck's depth, lighting, scale and responsive stage.
- Scrollable film-strip presentation.
- Services and contact video-backed hero treatments.
- Editorial section hierarchy, work-card interaction and mobile fallbacks.

## Engineering decisions

- Reused the existing Framer Motion and SmartVideo stack rather than introducing a new animation dependency without local build/performance verification.
- Did not modify Firestore records, media provider configuration, authentication, admin authorization, deployment settings or production data.
- Did not change the main branch.

## Verification status

This refinement was committed through the connected GitHub repository interface. The connected environment does not provide the project's local Vite/browser runtime, so no claim is made that a local production build, lint, test suite, real media playback or screenshot inspection was performed for these new commits.

Run the following from the local project after checking out this branch:

```powershell
npm ci
npm run lint
npm run test
node --test server/test-api.js
npm run build
npm run dev
```

Then inspect the homepage, Work, Services, About and Contact pages. In particular verify:
- Scroll-linked movement in the spatial film deck.
- Centre-film playback and pause behaviour.
- Admin-assigned Services and Contact hero media.
- Mobile and reduced-motion fallbacks.
