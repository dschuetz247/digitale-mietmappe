## Context

The motivation is in `proposal.md`. There is no spec delta: every requirement this touches already holds, as the proposal explains.

What exists today:

- **Tokens** (`src/app/globals.css`):
  - `--status-open #4fd1ff` (cyan) and `--status-done #a7a3c7` (muted grey-violet);
  - `--status-gap #ffc46b` and `--status-elapsed #d42a50`;
  - `--chart-2 #0b7a84`, the teal fill for "all recorded";
  - `--destructive #ff8a9a`.

  `theme-contrast.test.ts` reads every six-digit hex token. It checks text pairs at 4.5:1 on background, card and the glass composite (`card` at `--glass-alpha` over `--aurora-peak`), and boundaries at 3:1. For the calendar it checks the solid fills `foreground` on `chart-2` and `background` on `status-gap`.
- **Badge** (`src/components/ui/badge.tsx`):
  - elapsed: filled, with glow and pulse;
  - open and gap: a 15 % tint with a coloured edge;
  - done and dismissed: both use `status-done`.
- **Calendar** (`src/components/overview-card.tsx`): the `SQUARE` map gives solid fills.
  - all: `bg-chart-2`;
  - some: `bg-status-gap text-background`;
  - none: `bg-status-elapsed`, glowing;
  - nothing due: `bg-muted`.

  Today has an `outline-accent` ring, and each square shows ✓, ◐ or ✗ with a dot for entries.
- **Due list** (`src/components/due-list.tsx`):
  - The card heading is `font-heading text-[1.0625rem]`. The hint is a plain `<p>` at body size.
  - `ruleDetails()` renders a *Grundlage anzeigen* button that toggles `expandedId`. Behind it are the rule-set version, basis, note and dismissed reason, at `text-sm`.
  - *Verlauf* toggles `historyStepId`.
  - The `EDGE` map gives a coloured edge per state.
- **Home** (`src/components/case-workspace.tsx`): `main` is `flex-col gap-4`, and `OverviewCard` and `DueList` are direct children of it. The due list is `flex-col gap-2` inside, so the overview-to-list gap is 16 px against 8 px between cards.

## Goals / Non-Goals

**Goals:**
- One colour per state, the same everywhere: badge, card edge and calendar square.
- Every new colour pair is checked by the contrast test, including on glass and on its own tint.
- No change to content, order, accessible names, or the elapsed state's prominence.

**Non-Goals:**
- New states, symbols or strings. The one exception is removing the now-unused *Grundlage anzeigen* string.
- The project owner's text pass over the drafts.
- The exported case file, which keeps its own light styling.

## Decisions

**Colours.**

| State | Token | Value | Notes |
|---|---|---|---|
| offen | `--status-open` | `#a99bff` | violet, lighter than the button violet `#6d5cf6` so it passes as text |
| erledigt | `--status-done` | `#4ade80` | green |
| verworfen | `muted-foreground` | | grey; the dismissed variant stops sharing the done colour |
| nothing recorded (calendar) | `--status-missed` | `#ff8a9a` | the destructive red; `--status-elapsed` stays the filled badge red |

Measured, both `#a99bff` and `#4ade80` reach at least 4.98:1 on card, glass and their own 18 % tint over glass.

The new token is needed because `#d42a50` reaches only 2.9:1 as a symbol on its own tint, so it cannot serve as the calendar's red. `--chart-2` stays defined for any future chart but no longer fills a square.

**One tint recipe for squares and badges.**
- A state surface is the state colour at 18 % over the surface behind it, with a 1 px edge in the state colour at 60 % and the symbol or word in the full state colour.
- The contrast test gains these pairs: each of open, done, gap and missed as text on its 18 % tint over glass and over card.
- The old solid-fill pairs are removed, and the test says so as a requirement change.
- Nothing recorded keeps a red glow (`glow-elapsed` style), so a missed day still stands out more than the others, as elapsed does in the list.

**Rule details are part of the open card.**
- `ruleDetails()` loses its button and `expandedId` state, and always renders when the card is open.
- The *Grundlage anzeigen* string goes, and with it the code in `toggleCard` that closed the details.
- *Verlauf* keeps its toggle, because the history can run to dozens of lines.
- The order inside an open card stays as the specs ask: hint, then actions, then *Verlauf* (for a step), then rule details, then the dismiss panel.

**Type scale.**
- Card headings go up to `text-lg` (18 px).
- The hint and the rule details go to `text-xs` (12 px) with `leading-relaxed`: the hint in the foreground colour, the rule details muted.
- The due date and badges stay as they are.

This is the small-print exception in `visual-design`: explanatory text under a larger heading.

**Spacing.** `OverviewCard` and `DueList` are wrapped in one `flex-col gap-2` container inside `main`, so the overview sits 8 px above the first card, like the cards themselves. The surrounding `gap-4` between the other home-screen blocks stays.

**Tests.** The colour change is checked by the contrast test (token pairs) and a badge test asserting:
- done carries the done colour;
- dismissed carries the muted one;
- only elapsed glows.

The calendar test asserts that every square state is a tint with an edge and its symbol, with no solid fill. The due-list test asserts that an opened card shows the rule-set version, basis and note without a further press, and that *Verlauf* still needs one. Existing due-list and overview behaviour tests stay untouched.

## Risks / Trade-offs

- [Violet *offen* sits close to the violet primary button and the brand gradient] → The state violet is lighter and always appears as a tint with an edge and its word. The button is a filled gradient. The greyscale walkthrough checks they stay distinct.
- [12 px hints are harder to read one-handed in a dim room] → Chosen by the project owner. It is allowed only as small print under an 18 px heading, at 4.5:1 or better.
- [Always-visible rule details lengthen an open card] → Cards start closed, so the home screen does not grow. Only an opened card is longer.
