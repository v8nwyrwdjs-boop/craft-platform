# CRAFT mobile quality gate

Mobile is a first-class product surface, not a compressed desktop layout.

## Supported viewport test set

Run each critical route at these viewport widths:
- 320 × 720 — narrow legacy phone / overflow stress test.
- 360 × 800 — compact modern phone.
- 390 × 844 — common iPhone-sized viewport.
- 430 × 932 — large phone.
- 768 × 1024 — tablet portrait.
- 1024 × 768 — tablet landscape / desktop breakpoint transition.

## Routes and journeys to test

1. Homepage: header navigation, hero CTA, project showcase, directions, mentorship explanation, format discovery, footer.
2. Directions catalogue and each direction detail page.
3. Product concepts catalogue and individual concept detail pages.
4. Formats page, including all four anchors: self-study, mentorship, done-for-you, club.
5. Registration, login, password recovery, and auth callback result states.
6. Student dashboard: empty state, project creation form, project cards.
7. Learning programme: progress indicator, curriculum cards, locked/enrolled states, lesson content and assignment forms.
8. Admin: summary cards, enrollment controls, data tables, feedback form, status controls.

## Mobile acceptance criteria

- No horizontal page overflow at 320, 360, 390, 430, 768, or 1024 CSS px.
- No clipped headlines, buttons, form fields, cards, or important labels.
- Main navigation remains reachable; mobile navigation may scroll horizontally but must not disappear.
- Primary actions and form controls aim for at least 44 × 44 CSS px where practical. WCAG 2.2 AA Target Size (Minimum) requires 24 × 24 CSS px or sufficient spacing, subject to its exceptions.
- Text remains readable without pinch zoom; form fields use comfortable type sizes and spacing.
- Cards and multi-column grids collapse into a clear single-column or intentional two-column layout.
- Tables use an explicit horizontal scroll container rather than forcing page-wide overflow.
- Forms are full-width, keyboard-friendly, and retain visible labels and validation feedback.
- Motion is reduced when the user requests reduced motion; hover-only affordances are not required on touch devices.
- Sticky or anchored navigation does not obscure focused controls or section headings.
- Empty, loading, error, locked, and success states remain understandable.

## Performance and device checks

- Test on a real iOS Safari device and Android Chrome device, not only desktop responsive emulation.
- Check slow mobile network behavior, image loading, font loading, and layout shift.
- Verify keyboard opening does not hide the active field or submit action.
- Check orientation changes, safe-area insets, browser zoom, and long translated strings.
- Capture screenshots at the supported widths and compare before accepting visual changes.

## Current implementation status

A first mobile CSS refinement has been added for homepage, formats, authentication, dashboard, learning catalogue, and admin surfaces. This is a code-level pass, not a completed device QA sign-off. The route-by-route checks above remain required before production.

## Mobile navigation regression fixed

- [x] Keep the homepage's four primary section links visible below the brand/action row at widths up to 760 CSS px.
- [x] Allow horizontal navigation scrolling without hiding links or requiring hover.
- [x] Preserve 44px minimum navigation link height for touch interaction.
- [x] Offset the sticky scroll-story panel by the expanded mobile header height.
- [x] Verify the expanded header and sticky story together in browser screenshots at 320, 360, 390 and 430 CSS px (headless Chrome mobile emulation, 2026-11-21; not a physical device).

## Regression found and fixed from an iPhone screenshot

- [x] Remove emergency mid-word wrapping from the homepage hero heading; use normal Russian word boundaries and balanced heading wrapping.
- [x] Force the homepage hero to a single-column mobile layout so the illustration cannot occupy a narrow side column beside the headline or lead copy.
- [x] Keep the illustration centered below the hero copy with a bounded mobile height.
- [x] Use a single-column direction-card layout on narrow phones (390 CSS px and below) to prevent long Russian labels from being squeezed into narrow tiles.
- [ ] Re-check the latest deployed Preview on iOS Safari at 320, 360, 390 and 430 CSS px; CSS correction is committed and verified in the served stylesheet, but a screenshot/device pass is still required.
- [ ] Scan every public and authenticated route for similar clipped or mid-word heading breaks after the hero regression is confirmed fixed.

## Latest Preview smoke check

The Preview for commit `9b1265b09d3239a921e0289cd9d171ccad999bdd` returned HTTP 200 for:
`/`, `/formats`, `/directions`, `/directions/direction-01`, `/products`, `/products/C-01`, `/login`, `/register`, `/forgot-password`, `/learn`, and `/admin`.
This is a server-response smoke check only. It does not prove visual correctness, successful authenticated journeys, or device-level layout behavior.
The deployed CSS asset was fetched and confirmed to contain the mobile single-column hero, normal word-breaking, manual hyphenation, balanced heading rules, and narrow-phone direction-card layout. Automated CSS regression tests now guard these rules. All 23 automated tests passed in this Preview build. Carousel controls now expose 44px targets, and automatic rotation stops when reduced motion is requested.


## Cross-platform application refinements (source-level)

- [x] Catalog and format navigation uses a horizontally scrollable mobile row with 44px link targets.
- [x] Authentication, assignment, and staff-review controls are full-width constrained and use 16px input text to avoid iOS focus zoom.
- [x] Lesson content and learner responses can wrap long strings without widening the viewport.
- [x] Admin tables remain inside touch-scrollable containers; identifiers and review responses can wrap.
- [x] Hover-only elevation is removed on touch devices and interaction transitions respect reduced-motion.
- [x] Detail-page navigation landmarks have explicit accessible names.
- [ ] Run the Node security/mobile test suite and Next.js production build on the latest branch head.
- [ ] Inspect latest Preview screenshots at all supported widths and complete authenticated journeys.
- [ ] Verify on physical iOS Safari and Android Chrome.

The CSS and test assertions are source-level changes only. The final three items remain release blockers until execution evidence is recorded.

## Homepage story — headless browser pass (2026-11-21)

Production build served locally and driven by headless Chrome with software WebGL (SwiftShader); mobile emulation uses DPR 2, touch and an iOS user agent. Viewport screenshots were taken at several scroll positions per width.

- [x] 320×640, 360×740, 375×667, 390×844, 430×932, 768×1024 and 1024×768: no horizontal page overflow (scrollWidth equals clientWidth), no clipped Russian copy, all five stages visible and legible.
- [x] Short phones: below 720 CSS px of viewport height the story copy compacts and the stage fits completely (verified at 320×640 and 375×667). Before the fix the pinned story was 610px tall, so at 320×640 its bottom edge sat at 714px, below the fold.
- [x] 320px header: all four section links fit without being cut mid-word.
- [x] Reduced motion (320×640 and 390×844): the story is a static, non-pinned section showing a monitor composition, with no horizontal overflow.
- [x] Touch drags that start on the 3D stage scroll the page natively.
- [x] All 19 public routes (every direction and concept detail page) at 320, 360, 390, 430, 768 and 1024: scrollWidth equals clientWidth (114 checks). Two defects were found and fixed: catalogue hero headings overflowed at 320-360px (fixed 55px size against long Russian words; `/products/C-06` overflowed at every phone width because of a 16-letter word), and the "Подробнее" card links and account links were 12-15px tall (hit area is now at least 44px on coarse pointers).
- [ ] Not covered: authenticated routes, physical iOS Safari and Android Chrome, real-GPU performance, landscape phones (header plus pinned story leave very little height), browser zoom, safe-area insets.

## Application and catalogue sweep, headless browser pass (2026-11-29)

Production build served locally with a local Supabase stand-in (not a real project). Headless Chrome with software WebGL, touch emulation, mobile emulation up to 768 CSS px. Signed-in views used stand-in sessions for a student and a mentor.

- [x] 60 route views (public pages, 20 direction pages and 20 product pages, sign-in pages, student cabinet and learning, chat, team console) at 320, 360, 390, 430, 768 and 1024 CSS px, 360 page loads: scrollWidth equals clientWidth, exactly one h1 per page, no element past the right edge outside a scroller, no clipped text apart from the visually hidden `f-sr` pattern.
- [x] Touch targets: standalone text links were 26 px tall. They now get a 44 px hit area through a `pointer: coarse` pseudo-element (verified by computed size at 320 and 390), and filter links have a 44 px minimum width. Short word links such as "Чат" stay 27 to 35 px wide with generous spacing (WCAG 2.2 minimum is 24 px).
- [x] Text contrast (WCAG AA, 4.5:1 normal and 3:1 large text) on 17 routes at 390 and 1280 px (signed-in views, console, sign-in pages, catalogue samples), computed from each element's colour against its solid ancestor background: no findings after the placeholder colour was set to `--fg-3` (it measured 4.33:1 on the review textarea). Text tokens over the WebGL backdrop were measured against the darkest backdrop pixel on `/formats`: 4.98:1 or better (`--accent-text`), 5.24:1 for `--fg-3`. The home hero text over the brick stage was not re-measured.
- [x] Home text over the 3D stage (390, 768 and 1280 px, every half viewport of scroll, scene settled): contrast measured on rendered pixels, glyph pixels only (text mask taken from a separate frame), sticky header excluded. 627 text-line samples; none below 4.5:1 (3:1 for large text) at the 10th percentile except 3 links at 4.24:1 where the underline crosses descenders (median above 16:1). Not measured: frames in the middle of a scroll, when bricks fly across the copy.
- [x] 404 and error pages: unknown address (`global-not-found`), unknown direction, product and lesson (site `not-found`) at 320, 360, 430, 768 and 1024 px: no horizontal overflow, heading not clipped, 44 px buttons. Error boundaries of the site and the console checked at 390 px with a temporary throwing page (removed): heading, retry button and error code shown, error text not present in the HTML. Not tested: an error caused by a real Supabase failure.
- [x] Reduced motion (390x844 and 1280x800): zero animation-frame callbacks while idle and after scrolling, the brick stage is not mounted, the headline is present. With motion allowed three canvases keep rendering (background, logo, brick stage).
- [ ] Not verified: real Supabase, physical iOS Safari and Android Chrome, Safari and Firefox, frame time and battery on low-end phones (three continuously rendering canvases are the main risk there).

