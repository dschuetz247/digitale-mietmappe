## Why

The interface still wears the look adopted from the One X template in C77: flat violet-navy surfaces, one blue, Inter only, no icons and no depth. It reads as dated next to the tools a tenant uses every day, and a tool that looks neglected is harder to trust with a dispute. `visual-design` was written so that "the look can change without any of [its guarantees] being lost"; this change uses that room to replace the look with a new one of the project's own, *Aurora Glass*, and keeps every guarantee.

## What Changes

- **A new look, no longer derived from One X.** Near-black base; a slow, blurred violet-and-cyan light behind the content; frosted-glass surfaces with a fine gradient edge; a violet-to-indigo primary action with a soft glow; headings in a second, self-hosted display face (Space Grotesk) with the case title in a violet-to-cyan gradient; lucide icons beside state words and actions; an own wordmark and mark in place of the plain text header.
- **Restyled screens, same content and order.** Sign-in, home, the day sheet, add-entry, entry detail, demo banner and disclaimer, and support chat are restyled. The home screen still begins with the overview of days (`case-overview`). It keeps exactly the controls it has, and does not grow. The add-entry action stays in a glass bar fixed to the foot of the screen, so it can be reached with one hand. Entry types stay radio buttons, now shown as chips. The day sheet becomes a glass sheet that slides up from the bottom.
- **BREAKING (design credit): the One X credit is removed** from the sign-in and home screens and from the README, because the application no longer uses the template's design. The rule that no template logo or avatar appears stays.
- **New: decorative motion is optional.** The drifting light, the pulse on an elapsed state and the entrance transitions stop when the device asks for reduced motion. No information depends on any of them.
- **New: translucent surfaces keep their contrast.** Text on a glass surface must meet AA against that surface laid over the *brightest* point of the background light, not over the plain base colour.
- **The contrast test's palette changes.** The test asserted the One X grey `#8e8ba0` as the secondary text colour (C79). That pin goes with the template; the new grey is held to the same 4.5:1. This is a change of requirement, not a weakened test.
- Unchanged:
  - one dark theme and no light variant;
  - AA contrast, the 360 px size floors and minimum target sizes;
  - every state shown in words, with elapsed the most prominent;
  - no presentational request to another origin;
  - the light, printable case file.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-design`:
  - modifies *The adopted design is credited*: no credit, since the design is no longer adopted, but still no template marks;
  - adds *Decorative motion is optional*;
  - adds *Translucent surfaces keep their contrast*.

## Impact

- Code:
  - `src/app/globals.css` (tokens and new glass, glow and motion utilities);
  - `src/app/layout.tsx` (second font, background layer);
  - `src/components/ui/{button,card,badge,input}.tsx`;
  - `src/components/app-chrome.tsx` (header; `DesignCredit` removed);
  - `case-workspace.tsx`, `overview-card.tsx`, `due-list.tsx`, `entry-form.tsx`, `today-badge.tsx`, `support-chat.tsx`;
  - the sign-in, entry and demo pages;
  - `src/lib/strings/de.ts` (credit strings removed);
  - `README.md` (Credits section removed).
- Tests:
  - `src/app/__tests__/theme-contrast.test.ts` gains glass-composite pairs and drops the `#8e8ba0` pin;
  - new tests for the background layer and the motion rule;
  - all behaviour tests stay untouched.
- Dependencies: none new. Space Grotesk comes through `next/font/google`, which serves it from the application's own origin. lucide is already bundled.
- No data, endpoint, case-file or storage change. Rolling back means reverting the commits.
- Record: a new decision entry in `docs/mieter-buddy-master.md` superseding C77's adopted look and C79's pinned grey. It sits next to the change's own artifacts and does not replace them.
