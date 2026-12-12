The change carries no spec delta (`skip_specs`); the how is in `design.md`. Every task is test-first: write or extend the test, run it and see it fail for the right reason, then implement. Where an existing test asserts what this change replaces, the change of requirement is stated in the test.

## 1. Colours

- [x] 1.1 Extend `theme-contrast.test.ts` with each of open, done, gap and a new `status-missed` as text on its own 18 % tint over glass and over card, and replace the solid calendar fill pairs as a stated requirement change; run it and verify it fails because `status-missed` does not exist
- [x] 1.2 Set `--status-open #a99bff` and `--status-done #4ade80`, add `--status-missed #ff8a9a` with its Tailwind colour, and verify the contrast test passes
- [x] 1.3 Extend the badge test so that done uses the done colour, dismissed the muted colour, and only elapsed glows; change the badge variants accordingly, and verify the badge tests pass

## 2. Calendar

- [x] 2.1 Add an overview test asserting every square state is a tint with a coloured edge and its symbol, with no solid fill, today's ring and accessible names unchanged; restyle the `SQUARE` map (all = done green, some = amber, none = missed red with glow, nothing due = faint glass), and verify it passes with the existing overview tests untouched

## 3. Due cards and spacing

- [x] 3.1 Add a due-list test that an opened card shows rule-set version, basis and note without a further press while *Verlauf* still needs one; remove the *Grundlage anzeigen* toggle, its `expandedId` state and its string, and verify the due-list tests pass
- [x] 3.2 Set card headings to `text-lg` and the hint and rule details to `text-xs` under them, and verify a test checks the hint and rule details are 12 px small print under a larger heading
- [x] 3.3 Wrap the overview and the due list in one `gap-2` container on the home screen, and verify at 360 px in the browser that the overview-to-first-card gap equals the gap between cards

## 4. Verification

- [x] 4.1 Run `npm test` and `npm run lint`, and verify both pass
- [x] 4.2 Walk the demo at 360 px in the browser in colour and in greyscale with reduced motion: every state reads from its word, elapsed is the most prominent, offen is violet and erledigt green, the calendar squares are tinted glass, an opened card shows its rule details at once, and nothing scrolls horizontally
- [x] 4.3 Run `openspec validate status-colours-and-density --strict` and verify it passes
