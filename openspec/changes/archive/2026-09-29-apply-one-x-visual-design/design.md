## Context

See `proposal.md` — Why. The requirements are in `specs/visual-design/spec.md`.

What exists today:

- **Theme.** `src/app/globals.css` carries shadcn's neutral token set twice — a light `:root` and a `.dark` block — and nothing ever applies `.dark`, so the app renders light.
- **Font.** `src/app/layout.tsx` loads Geist through `next/font/google` into `--font-geist-sans`, but the theme maps `--font-sans` to `var(--font-sans)` — itself — so the sans stack never resolves to Geist. The font the app shows today is the browser's fallback.
- **Components.** Only `button` and `input` exist under `src/components/ui/`; screens are built from those and plain elements. The due list shows state as a German word (*überfällig*) with no visual treatment.
- **Case file.** `src/lib/case-file/render.ts` embeds its own light stylesheet inline and references none of the app's CSS. The spec's last requirement already holds; this change must keep it holding.
- **Template.** The One X file is a public Figma Community file under CC BY 4.0. Its exact colour values are in the file's styles, visible to anyone who opens it in Figma; the build sampled them from a screenshot of its frames, which is exact for large areas and too coarse for thin chip outlines.

## Goals / Non-Goals

**Goals:**
- Replace the neutral tokens with the template's palette as a single dark set, and change nothing about what any screen contains or in what order.
- Make the contrast requirement checkable by a test rather than by eye.

**Non-Goals:**
- Any component the template has and the app does not need: the timeline, bar charts, avatars, notification lists. The heatmap is C78's change.
- Pixel fidelity to the template. The look is the template's; the measurements are the spec's.
- Restyling the case file.

## Decisions

**One token set on `:root`, the light set and `.dark` removed.**
Dark only means there is nothing to switch. Keeping the light set and adding `class="dark"` to `<html>` was the alternative; it leaves a second, unmaintained set of values that will drift and that nothing tests, and invites someone to wire up a toggle the spec rules out. The shadcn variable *names* stay, so every existing and generated component picks up the palette without per-component colours.

**Palette taken from the template's styles, then adjusted until the contrast test passes.**
The template's values are the starting point, and the contrast test decides where they move. Measured on colours sampled pixel by pixel from the template, its secondary grey (`#8e8ba0`) reaches 5.2:1 on its card and its dimmest grey 4.56:1, so the grey is kept as it is (C79, correcting C77's assumption that it fell short); its chip text, far under 12 px at phone size, is what is raised. Where a token and the test conflict, the token moves. The alternative — keeping the template's values and adding per-component overrides — hides the deviation in components, where no test sees it.

**Contrast is asserted by a unit test over the token pairs.**
A Jest test reads the foreground/background pairs the interface actually uses from the token definitions, converts them to sRGB and computes the WCAG ratio, failing below 4.5:1 for text and 3:1 for control boundaries. An in-browser accessibility scan was the alternative; it needs a browser runner the project does not have and checks rendered pages one at a time, whereas the pairs are finite and known. What the unit test cannot see — a component using an unlisted pair — is covered by the walkthrough task.

**Inter through `next/font/google`, bound to `--font-sans`.**
The framework's font module downloads the font at build time and serves it from the application's own origin; the browser makes no request to Google (the bundled Next.js docs state this for self-hosted Google fonts). That satisfies the no-third-party requirement with no font files in the repository. `next/font/local` with committed files was the alternative; the outcome is identical and it adds binary files to maintain. Binding Inter's variable to `--font-sans` also fixes the self-reference that leaves the app on the fallback font today.

**Status chips as one badge component with a variant per state.**
Elapsed is filled, open and done are outlined, done is muted — weight and fill carry prominence, the German word carries meaning, so greyscale loses nothing. A gap tally uses the same component. Colour-only dots, as the template uses on its avatars, were rejected by the spec.

**No logo; a wordmark.**
The app has no logo, and the template's is One X's. The header carries *Mieter Buddy* set in Inter. Designing a logo is not part of this change.

**Attribution on the sign-in and home screens' foot, and in the README.**
Those are the two screens every tenant reaches. The in-app line is a string like any other and lives in the resource file `propagate-c71-interface-decisions` creates. A separate About screen was the alternative; it would be a fourth screen for one line.

## Risks / Trade-offs

- [A dark interface is harder to read in bright daylight] → Accepted with dark-only; recording mostly happens indoors. Contrast above AA narrows the gap.
- [Palette values sampled rather than read from the file drift from the template] → Read them from the Figma file's styles where possible; the look is the goal, not the hex values.
- [Contrast fixes make the app look less like the template] → Intended where needed; the spec says legibility wins. In practice the drift is confined to chip size and to status and border colours the screenshot was too coarse to sample; the template's text colours pass as they are.
- [Restyling components that `propagate-c71-interface-decisions` is also rewriting causes churn and conflicts] → Build that change first; this change then restyles components that already hold their final structure and strings.
- [A presentational request to a third party slips in later, e.g. an icon CDN] → The walkthrough task checks the network log; lucide icons are bundled, not fetched.

## Migration Plan

None. Styling ships with the next deployment and has no data consequences; rolling back is reverting the commit. No stored data, case file or endpoint changes.
