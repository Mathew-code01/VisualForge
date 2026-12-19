# VisualForge public foundation and Phase 1–2 implementation notes

## Foundation currently in source

- Brand assets remain the supplied Big Day logo variations in `src/assets/`; the interface uses the existing light and dark marks.
- Semantic surface, text, border, blue, layout-gutter, and motion tokens are available in `src/styles/theme.css` alongside the existing legacy token aliases. The foundation uses Lora/Georgia for display, Inter/system sans for interface text, a 1440px wide content cap, and a fluid 16px–64px type scale.
- Shared navigation uses a direct desktop route list, a mobile drawer, and the existing Services mega-menu. Admin navigation remains separate in `src/components/admin/AdminNavigation.jsx`.
- Existing `SmartVideo` playback remains the presentation layer for Publitio/native video and Vimeo; no provider or Firestore schema migration was made.

### Token reference

| Role | Token(s) |
| --- | --- |
| Light surfaces | `--surface-canvas: #f7f7f5`, `--surface-primary: #fff`, `--surface-muted: #efefed` |
| Dark surface / text | `--surface-inverse: #101113`, `--text-primary: #17191c`, `--text-secondary: #5d626a`, `--text-inverse: #f7f7f5` |
| Brand / focus | `--brand-blue: #315fe8`, `--brand-blue-hover: #244bc4`, `--brand-blue-tint: #e9efff`, `--focus-ring: #315fe8` |
| Layout / motion | `--layout-gutter: clamp(1rem, 4vw, 4rem)`, `--content-wide: 1440px`, `--motion-standard: 240ms`, `--motion-enter: 520ms` |

Responsive layout uses the fluid gutter and existing page breakpoints; navigation switches to its mobile drawer at 901px. Motion uses Framer Motion where already present and global reduced-motion overrides.

Motion guidance: use the existing 240ms interaction / 520ms entrance tokens for restrained transitions, avoid blocking route changes, keep off-screen media lazy, and do not autoplay `SmartVideo` when reduced motion is requested. Reusable public foundations include `SiteHeader`, `SiteFooter`, `SmartVideo`, project cards, category/search/sort controls, page-level loading/error/empty states, and labeled contact fields. The existing admin navigation remains independent of public navigation.

## Public data visibility

`src/firebase/publicVideos.js` is the client-side public selection policy. It accepts active documents only and, when the `pageVisibility` object explicitly contains the current page key, requires that value to be `true`. Legacy records without the object remain visible when active. This does not replace Firestore security rules; public reads should still be governed by backend/Firebase rules and only published content should be made publicly readable.

The selector is applied to Home, Work, Work Detail, Services, Insights, About, and Contact data reads. Admin library reads intentionally continue to use unfiltered `getVideos()`.

## Public experience changes

- `/`: Homepage hero, service overview, edit workflow, featured work copy, and enquiry CTA now describe video editing/post-production rather than generic digital-agency offerings. Featured project metadata is rendered only when present.
- `/work`: Archive uses categories derived from fetched projects, plus search and newest/oldest controls. Unsupported project/client totals and unverified testimonial quotes were removed. Empty states describe unpublished archive content rather than claiming new work is in production.
- `/work/:id`: Native video controls are retained; Vimeo embeds use the existing `resourceId` when available. Resolution, duration, year, description, client, and category are optional and are not fabricated when absent. Share uses the native Web Share API where available, clipboard where supported, and a selectable link fallback. Existing Firestore and media references remain untouched.
- `/services`: Service labels, process, FAQs, and navigation anchors now use commercial editing, short-form content, motion, and finishing language.
- `/about`: Background is framed as the supplied progression from graphic design through UX design to video editing. Unsupported numeric claims and static testimonial quotes were removed; video examples use the public visibility selector.
- `/insights`: No article collection/detail model was found, so fabricated article/resource cards and dead `/insights/:id` links were removed. The page presents real published video projects with loading, error, and empty states.
- `/contact`: Enquiry choices and FAQs describe video work. Native constraint validation is explicitly triggered before showing the “not sent” state; the page still opens a user-reviewed `mailto:` draft and does not imply server submission.
- Public footer now links Insights and valid service section anchors; placeholder `#` social links and nonexistent nested service routes were removed.

Legacy content replaced in-place includes the homepage generic agency services/process copy, fabricated Work/About metrics and testimonial sections, unsupported default project specifications, and static Insights article/resource cards. No backend, admin page, database record, or media provider was removed.

## Preserved functionality and boundaries

- Firebase Authentication/custom admin-claim routes, existing admin pages, and admin `getVideos()` access remain in place.
- Firestore collection/schema, existing Publitio/Vimeo references and `SmartVideo`/native player paths were not migrated.
- Public routes remain `/`, `/work`, `/work/:id`, `/services`, `/about`, `/contact`, and `/insights`; no insight-detail route was added because no article model exists.
- Route components are lazy-loaded in `src/main.jsx`; the Vite config separates the existing React, Firebase, Motion, icons, and router bundles. No package dependency was added.
- Files/sections replaced in place: homepage copy in `HomeHero`, `ServicesOverview`, `ProblemSection`, `ClaritySection`, `FeaturedWork`, and `HomeCTA`; unsupported outcomes/testimonial sections in Work/About; and static Insights content. The underlying React components and their existing CSS modules were retained.

## Submission integration boundary

The contact form and newsletter do not have a verified submission API. The UI must not claim delivery or subscription. Contact currently discloses this and opens a prefilled `mailto:` draft; newsletter signup similarly discloses that no subscription was created and offers an email request. Phase 3 should provide authenticated/rate-limited public enquiry and opt-in subscription endpoints, validation, spam controls, delivery/retention policy, and explicit success/error response contracts before replacing these disclosures.

## Phase 3 integration requirements

- Keep existing `videos` fields (`status`, `pageVisibility`, `platform`, `resourceId`, `url`, `thumbnail`) compatible.
- Protect upload/delete operations with verified admin authorization and validate media type, size, and ownership server-side.
- Add upload-session and processing-state contracts without exposing provider credentials.
- Define public project visibility enforcement at the data boundary; client filtering is presentation logic, not access control.
- Add enquiry submission with explicit accepted/rejected outcomes and idempotency/spam safeguards.

## Phase 4 integration requirements

- Preserve Firebase Auth and the admin custom-claim guard while adding CMS workflows.
- Add project editor, media library, taxonomy, publishing review, enquiry inbox, users/roles, activity history, and recovery/version history as separately scoped admin features.
- Maintain existing upload and video CRUD API contracts until deliberate migration planning.

## Verification status and known limitations

- `npm run build` passed after removing the malformed empty media rule from `src/styles/pages/home.css`; current output uses route-level chunks and the Firebase vendor chunk is approximately 484 KB.
- `npm run lint` passes with 0 errors and 7 warnings. The warnings are stale/unused `eslint-disable no-unused-vars` directives in existing About/Insights component files.
- The integrated browser automation namespace was unavailable. Desktop and 390px mobile screenshots were captured with local headless Chrome and are in `docs/implementation/screenshots/` (Home, Work, Services, About, Contact, and Insights; not every route has both viewport sizes).
- Visual inspection surfaced narrow-screen hero text/button clipping. Home and Contact now use capped mobile editorial columns and their latest 390px captures fit; the Work hero paragraph still appears clipped in the available headless capture and needs a real-device/browser-session follow-up.
- Firestore project data was not available to verify live imagery, query visibility, or video playback. Insights showed its loading state in the captured render; this is not treated as proof of data availability.
- A complete keyboard/screen-reader/contrast audit and viewport sweep at every requested width (320–1920px) remain outstanding.

## Follow-up verification

- The built preview returned HTTP 200 with the SPA shell for `/`, `/work`, `/services`, `/about`, `/contact`, `/insights`, `/work/example`, and an unknown path. This verifies SPA fallback delivery only; it does not verify client-side rendering, Firestore access, or playback.
- Route-level lazy loading and vendor chunking were added. Latest production output has page chunks; the Firebase vendor chunk is approximately 484 KB, and no CSS parse warning remains.
- The earlier lint-cleanup attempt that removed Motion imports was reverted because those imports are required at runtime. The ESLint config now recognizes Framer Motion's `motion.*` JSX namespace; a duplicate unused section helper, dead AdminVideos description handler, and `useInView` dependency warning were also cleaned up. The CSS parser warning is fixed and production build passes. `npm run lint` passes with 0 errors / 7 stale-directive warnings. No automated test script is defined in `package.json`.

## Browser screenshot inventory

- Desktop: `home-desktop.png`, `work-desktop.png`, `services-desktop.png`, `about-desktop.png`, `contact-desktop.png`, `insights-desktop.png`.
- Latest 390px captures: `home-mobile-capped.png`, `work-mobile-capped.png`, `contact-mobile-capped.png`.
- These are visual snapshots, not end-to-end assertions. Home and Contact render within the capture; Work still needs its hero paragraph clipping resolved and then recaptured before mobile layout is signed off.
