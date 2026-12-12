# Design

## Context

`src/components/due-list.tsx` renders two card shapes from `buildHomeRows`: a non-recurring obligation card and a recurring-step card. Both already contain two small disclosures (`Grundlage anzeigen`, `Verlauf anzeigen`) that use `useState` and `aria-expanded`. The component comment cites the playbooks rule this change refines (see `specs/playbooks/spec.md`).

`src/components/entry-form.tsx` renders a bare `<input type="file">` for the `attachment` and `communication` kinds. `src/components/case-file-actions.tsx` already uses the pattern this change needs: a hidden `<input type="file">` opened from a visible `Button` through a ref.

Component tests render with `react-dom/client` and `act` directly (see `src/components/__tests__/today-badge.test.tsx`). There is no Testing Library.

## Goals / Non-Goals

**Goals:**
- One collapse mechanism for both card shapes, built on the disclosure idiom already in the file.
- The visible picker button reuses the existing `case-file-actions` pattern, so there is one way to do this in the codebase.

**Non-Goals:**
- No animation library and no new shadcn component (Collapsible, Accordion). A plain `useState` disclosure matches the file's existing idiom and adds no dependency.
- No change to the day overview card, the entry form's other fields, or attachment processing.
- No persisted UI state (not localStorage, not IndexedDB). The spec forbids it, and it would be the first UI preference the app stores.

## Decisions

**D1: Open state is a `Set<string>` of card ids in `DueList` state.** Several cards can be open at once. Having one card close another (accordion behaviour) was considered and rejected: a tenant comparing two due steps would lose one each time they open the other. The set lives in component state only, so a remount (navigation, reload) closes everything, which is exactly the spec's "starts closed" rule.

**D2: The whole card header is the toggle.** Label, state badge, due date and tally go inside a single `<button type="button" aria-expanded aria-controls>` with a chevron that turns when open. Alternative considered: a separate small "Details" link. Rejected because it's a 24 px target competing with the card, and because tapping the label is what tenants do today to act. With the header as the toggle, that tap now reveals the hint. The button carries an accessible name of the form "‹label›, Hinweis und Aktionen anzeigen/ausblenden" (strings in `de.dueList`), so screen readers announce what opening it does.

**D3: Order inside the open card is hint → actions → history → rule basis → dismiss panel.** The hint comes directly before `Erledigen` / `Trifft nicht zu`, so the eye meets it on the way to the button (the spec's "with the hint above them"). An obligation with no hint still collapses and still hides its actions, so both card shapes behave the same way.

**D4: Collapsing a card also closes its inner panels.** If a card is closed while its history, rule basis or dismiss panel is open, that inner state is cleared too (`expandedId`, `historyStepId`, `dismissingId` + `reason`). Otherwise reopening the card would show a half-filled dismissal reason from earlier, which looks like a draft the tenant never meant to keep.

**D5: Picker button = outline `Button`, default size, label `Datei auswählen` / `Dateien auswählen`.** The input keeps `accept`, `multiple`, no `capture`, and gets `className="hidden"` plus a ref. The existing `<label>` text (`Foto oder PDF`, `… (optional)`) stays above it as visible context and is tied to the button by `aria-describedby`, because a label pointing at a hidden input labels nothing. The input's `value` is reset after each choice, so choosing the same file again still fires `onChange`. The `filesReady` count line is kept unchanged. The button is not the screen's primary action (that's `Speichern`), so the 24 px minimum target applies, and the default button size already exceeds it.

## Risks / Trade-offs

- [Tenants stop reading hints because the cards start closed] → This is the trade the user chose. It's mitigated by D2/D3: the hint can't be skipped on the way to acting, and the entry form still repeats it (that part of the requirement is unchanged).
- [An extra tap to act on every due step] → Accepted. The spec makes it deliberate. Elapsed state stays visible on the closed card through the badge, which already isn't conveyed by colour alone, so urgency isn't hidden.
- [Hidden file input breaks keyboard access] → The visible `Button` is focusable and calls `input.click()`, the same as the open-case-file button that already ships.

## Migration Plan

UI only. Nothing is stored, so there's nothing to migrate. Rollback is a revert.
