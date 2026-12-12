# Tasks

Every implementation task is test-first (`.claude/rules/project-quality.md`): write the test, run it and show it fails for the right reason, then implement.

## 1. Collapsible due cards (playbooks)

- [x] 1.1 Add `de.dueList` strings for the card toggle's accessible name (open/close, naming the label) and verify `npm test -- src/lib/strings` still passes
- [x] 1.2 Write `src/components/__tests__/due-list.test.tsx` (store, rules and `next/navigation` mocked; one recurring step plus one non-recurring obligation), asserting on first render: every card header is a button with `aria-expanded="false"`; label, state badge, due date and tally are visible; no hint, no `Erledigen`, no `Trifft nicht zu`. Run it and confirm it fails because the hint and actions are currently rendered
- [x] 1.3 Add tests: opening a card shows the hint followed by the actions in document order; tapping `Erledigen` there navigates to the entry form with `obligationId`; two cards can be open at once; closing a card with an open dismiss panel and reopening it shows an empty, closed panel (design D4). Run them and confirm they fail
- [x] 1.4 Add a test that unmounting and remounting `DueList` brings every card back closed ("Open cards do not stay open"). Run it and confirm it fails or is vacuous before 1.5
- [x] 1.5 Implement the collapse in `src/components/due-list.tsx` per design D1–D4 (open-id `Set`, header button with chevron + `aria-controls`, hint → actions → history → rule basis → dismiss inside the open part, inner state cleared on close) and update the component's doc comment to cite the refined rule. Verify 1.2–1.4 pass

## 2. Visible file picker button (evidence-capture)

- [x] 2.1 Add `de.entryForm` strings `Datei auswählen` / `Dateien auswählen` and verify `npm test -- src/lib/strings` passes
- [x] 2.2 Write `src/components/__tests__/entry-form-files.test.tsx` (store and navigation mocked): for the `Foto` type a visible button named `Dateien auswählen` exists; clicking it calls `click()` on the hidden file input; the input keeps `accept="image/*,application/pdf"`, `multiple` and no `capture`; after a change event with two files (processing mocked) the form shows `2 Dateien bereit zum Speichern`. Run it and confirm it fails because there is no button
- [x] 2.3 Implement design D5 in `src/components/entry-form.tsx` (hidden input with ref, outline `Button`, label tied by `aria-describedby`, input value reset after each choice). Verify 2.2 passes

## 3. Verification

- [x] 3.1 Run `npm test` and `npm run lint` and report both results
- [x] 3.2 Run the app in demo mode at a 360 px viewport and check that the home screen opens with every due card closed, that opening a step shows the hint above `Erledigen`, and that the `Foto` entry shows a visible `Dateien auswählen` button that opens the OS file picker. Record the result in the PR description
