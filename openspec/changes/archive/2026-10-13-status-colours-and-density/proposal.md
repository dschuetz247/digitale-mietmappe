## Why

The project owner reviewed the Aurora Glass screens for the demo presentation and found that they do not yet read at a glance:

- *offen* is cyan and looks like green, so an item the tenant still has to act on looks finished;
- *erledigt* is a muted grey, so a finished item does not look finished;
- the calendar's solid colour blocks look dated next to the glass around them;
- the overview sits further from the due list than the due cards sit from each other;
- an expanded due card hides its rule details behind a second toggle;
- the explanation under a step is as large as the step's own heading.

This change fixes how the existing content is presented. What the screens contain and in what order stays the same.

## What Changes

- **Status colours.**
  - *offen* becomes violet, as a tint with an edge, so it reads as "something to do".
  - *erledigt* becomes green.
  - *überfällig* stays red, filled and glowing, and remains the most prominent state.
  - Gap tallies (*Lücken*) stay amber.
  - *verworfen* moves to the muted grey, so it does not inherit the new green.
  - Every state still carries its word and icon.
- **Calendar.** The day squares match the state colours: all recorded is the green of *erledigt*, partly recorded is amber, and nothing recorded is red. Each square is tinted glass with a coloured edge and the existing symbol. Nothing due is faint glass. The symbols, today's ring and the accessible names are unchanged.
- **Spacing.** The gap between the *Überblick* card and the first due card becomes the same 8 px as between due cards.
- **Expanded cards show everything at once.**
  - Opening a due card shows the hint, the actions and the rule details: rule-set version, *Grundlage: Fiktives Regelwerk* and the note. The *Grundlage anzeigen* toggle goes.
  - Only *Verlauf* keeps its own toggle.
  - Pressing *Verwerfen* still asks for a reason, since that is an action and not text.
- **Smaller explanatory text.** Step hints and rule details are set at 12 px under a larger card heading, which `visual-design`'s small-print exception allows.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Every change here is presentation within the existing requirements:
- `case-overview` asks for a symbol as well as a colour, and gets both.
- `playbooks` asks for cards that start closed and show the hint above the controls, and still gets it.
- `obligations-engine` asks for the basis and note on request; opening a card is that request.
- `visual-design` keeps every state in words with elapsed most prominent, and already allows 12 px small print under a heading.

The change therefore declares `skip_specs`.

## Impact

- `src/app/globals.css`: `--status-open` and `--status-done` change. A `--status-missed` token is added for the calendar's red, and `--chart-2` is no longer used for a fill.
- `src/app/__tests__/theme-contrast.test.ts`: the solid-fill calendar pairs (`foreground` on `chart-2`, `background` on `status-gap`) are replaced by symbol-on-tint pairs. That is a stated requirement change in the test.
- Component changes:
  - `src/components/ui/badge.tsx`: the *erledigt* and *verworfen* variants.
  - `src/components/overview-card.tsx`: the day squares.
  - `src/components/due-list.tsx`: rule details always shown, text sizes, the state edge.
  - `src/components/case-workspace.tsx`: the gap.
- No data, spec, string or behaviour change beyond the removed toggle.
