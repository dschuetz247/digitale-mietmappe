Requirements are in `specs/visual-design/spec.md` and the unchanged parts of the main `visual-design` spec; the how is in `design.md`. Every task is test-first: write or extend the test, run it and see it fail for the right reason, then implement. Behaviour tests stay untouched.

## 1. Theme foundation

- [x] 1.1 Extend `theme-contrast.test.ts` to read `--glass-alpha` and `--aurora-peak`, add the glass-composite pairs (foreground, muted-foreground, every status colour and the badge tints over `blend(card, glassAlpha, auroraPeak)`), and replace the `#8e8ba0` pin with a requirement-change note; run it and verify it fails because the tokens do not exist yet
- [x] 1.2 Replace the `:root` token set in `src/app/globals.css` with the Aurora Glass palette from `design.md`, adding `--glass-alpha` and `--aurora-peak`, tune values until the contrast test passes, and verify `npm test -- theme-contrast` is green
- [x] 1.3 Add a test that reads `globals.css` and fails if any `animation` or `transition` declaration for a decorative keyframe sits outside `@media (prefers-reduced-motion: no-preference)`; then add the `glass`, `glass-solid`, `glow-primary`, `glow-elapsed` and `text-gradient` utilities, the `@supports` opaque fallback and the `aurora-drift`, `glow-pulse` and `slide-up` keyframes, and verify the test passes
- [x] 1.4 Load Space Grotesk through `next/font/google` in `src/app/layout.tsx`, bind it to `--font-heading`, and verify in the browser that headings compute to Space Grotesk and the network log shows no request to a Google origin

## 2. Shared components

- [x] 2.1 Test-first, add `src/components/aurora-background.tsx` (aria-hidden, no focusable content), mount it once in `layout.tsx`, and verify its test passes and the light shows behind every screen
- [x] 2.2 Restyle `ui/card.tsx` as glass by default with a `solid` variant, `ui/button.tsx` (gradient + glow default, glass outline, `pill` still at least 44 px high) and `ui/input.tsx` (glass field, cyan focus ring), and verify existing tests pass and the pill measures at least 44 px in the browser
- [x] 2.3 Restyle `ui/badge.tsx` per `design.md` with an `aria-hidden` lucide icon per state, and verify in a greyscale screenshot with reduced motion on that every state reads from its word and elapsed is the most prominent
- [x] 2.4 Replace the header in `app-chrome.tsx` with a sticky glass bar carrying an own inline-SVG mark and the wordmark, and verify no template image asset exists in the repository

## 3. Screens

- [x] 3.1 Restyle the home screen in `case-workspace.tsx` with order and controls unchanged, moving the add-entry pill into a fixed glass foot bar with safe-area and `main` bottom padding, and verify at 360×640 that the overview is the first content after the title block, nothing is hidden under the bar, and the existing home tests pass
- [x] 3.2 Restyle `overview-card.tsx` (glass day chips, state glow, today ring) and turn the day sheet into a glass bottom sheet with a blurred scrim, handle bar and motion-safe slide-up, and verify the overview tests pass and Escape, focus and `?day=` back navigation still work in the browser
- [x] 3.3 Restyle `due-list.tsx` rows as glass cards with a state-coloured edge and an animated chevron, and verify the due-list and ordering tests pass untouched and every card still starts closed
- [x] 3.4 Restyle `entry-form.tsx` and the entry pages (glass sections, entry-type radios shown as chips, rounded thumbnail grid, file input keeping `hidden`), and verify `entry-form-files.test.tsx` and the other entry tests pass untouched
- [x] 3.5 Restyle the sign-in page as a hero with one glass card, keeping a single real code input, and verify the sign-in page tests pass untouched
- [x] 3.6 Restyle the demo banner and disclaimer page, `today-badge.tsx` and `support-chat.tsx` (glowing button above the foot bar, glass panel), and verify their tests pass and the chat button does not overlap the foot bar at 360 px

## 4. Credit and record

- [x] 4.1 Remove `DesignCredit`, its uses on the sign-in and home screens, the `de.credit` strings and the README Credits section, and verify a repository search finds no "One X" outside `docs/` and `openspec/`
- [x] 4.2 Add a decision entry to `docs/mieter-buddy-master.md` (and `docs/changelog-detail.md`) superseding C77's adopted look and C79's pinned grey, and verify both reference this change

## 5. Verification

- [x] 5.1 Run `npm test` and `npm run lint` and verify both pass
- [x] 5.2 Walk every screen at 360 px in the browser (sign-in, home with elapsed, open, done and gap present via `/demo`, day sheet, new entry, entry detail, support chat), and verify no horizontal scroll, no text below 12 px, body text at least 16 px, the network log shows no presentational request to another origin, and with reduced motion emulated nothing moves
- [x] 5.3 Export a case file and verify it still prints as dark text on a light page with none of the application's styles
- [x] 5.4 Run `openspec validate aurora-glass-redesign --strict` and verify it passes
