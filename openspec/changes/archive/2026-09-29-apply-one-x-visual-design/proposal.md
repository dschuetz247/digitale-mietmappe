## Why

The app still wears shadcn's neutral defaults, and nothing in the specifications says how it should look or what a look may not cost. C77 adopts a visual design from the *One X Figma Template – Task Management Mobile App* (One X Group, CC BY 4.0) and sets the conditions it has to meet — legibility at 360 px, no third-party requests, a licence obligation — which are behaviour a tenant or a licensor can check, and so belong in a spec rather than only in a stylesheet.

## What Changes

- **A look, and only a look.** Colours, Inter, cards for due items and step rows, outlined status chips with elapsed the loudest, pill buttons for the primary action. The three screens and everything C71 settled about what is on them are unchanged.
- **Dark only.** One theme, whatever the device's own light or dark setting.
- **Legibility overrides the template.** Text meets WCAG 2.2 AA contrast and nothing is too small to read at 360 px. Where the template falls short — its chip text is far too small — the requirement wins; its secondary grey, measured, already passes and is kept (C79).
- **A state is never told by colour alone.** Every status chip carries its word.
- **Nothing presentational is fetched from another origin.** Inter is served with the app, never from Google.
- **The template is credited.** CC BY 4.0 requires attribution: in the README and on one line inside the app. The template's logo and avatars are not used.
- **The case file is not restyled.** It keeps its own light, printable styling; the app's theme never reaches it.
- **Not in this change:** the overview heatmap (C78) and the demo mode (C75), which are proposed separately and will be built in this look.

## Capabilities

### New Capabilities
- `visual-design`: how the interface is presented — one dark theme, legibility at the minimum viewport, state never conveyed by colour alone, no third-party presentational requests, attribution of the adopted design, and the case file kept outside the app's theme.

### Modified Capabilities
None. No existing requirement changes; the screen structure the other capabilities describe is untouched.

## Impact

- **Code:** the theme tokens and base layer in `src/app/globals.css`; the font setup in `src/app/layout.tsx`; the UI components under `src/components/` and `src/components/ui/` (new card and badge components alongside the existing button and input). The case-file renderer only gains an explicit light background, so the file never inherits a dark page from a reader's settings.
- **Dependencies:** none new — Inter comes through the framework's existing font module, which self-hosts it at build time.
- **Sequencing:** `propagate-c71-interface-decisions` should land first, or alongside: it moves every string into one resource file and touches the same components; the in-app attribution line is one of those strings.
- **Licence:** the attribution is a condition of using the design at all, not a courtesy.
- Sources: `docs/mieter-buddy-master.md` C77 and C79, `docs/changelog-detail.md` C77 and C79, `docs/detail-ex-10-requirements.md` §9, `docs/detail-mvp-build-shape.md` §1.
