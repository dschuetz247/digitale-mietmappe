## Context

See `proposal.md` — Why. Requirements are in `specs/case-overview/spec.md` and `specs/case-management/spec.md`.

What exists and what this builds on:

- **The engine** (`src/lib/rules/engine.ts`) is a pure `deriveObligations` over case, entries, existing obligations, rules, playbook steps and an injected `today`. It materialises only the current and next occurrence of each recurring step, as `playbooks` requires. Nothing today enumerates past occurrences.
- **The step tally** does not exist yet. `propagate-c71-interface-decisions` task 3.1 builds it as a derivation over the authored schedule, the case and the entries carrying each `playbookStepId`; its design defines *recorded* as the count of those entries and *gaps* as expected minus recorded.
- **Entries** carry `occurredAt`, `recordedAt`, `playbookStepId` (set when made from a due step), `correctsEntryId` and `attachmentIds`; attachments hold base64 data, images re-encoded as JPEG. The store is append-only.
- **The home screen** is `src/components/case-workspace.tsx` with `DueList` beneath it. There is no route for viewing an entry; the entry form is `/entries/new`.
- **Look and sizes** come from `apply-one-x-visual-design`: its tokens, badge and card, AA contrast, 24 px minimum targets.

## Goals / Non-Goals

**Goals:**
- One derivation that yields per-occurrence recorded/missed status, from which both the step tally and the overview are computed, so they cannot disagree.
- An overview whose size and cost do not grow with the case's length on screen.

**Non-Goals:**
- Editing, correcting or late-recording from the overview. Corrections still go through the entry form's picker.
- A chronology, a search or a filter over entries.
- Per-step heatmaps on the step rows. The step history C71 specifies stays as it is.

## Decisions

**Per-occurrence status is the shared primitive, and the tally is its sum.**
A derivation `(case, schedule, entries, one-off obligations, today) → occurrences with status` enumerates every occurrence from the case's start to `today` and marks each recorded, missed or not yet due. The step tally is a count over it; the overview is a group-by-day over it. The alternative — computing the overview separately from the tally — would let the two disagree, and the spec requires that summing a step's days reproduces its tally.

**An entry fills at most one occurrence: the one it was recorded for, otherwise the one whose window its `occurredAt` falls in.**
An occurrence's window runs from its due time until the next occurrence of the same step falls due — the same moment `playbooks` makes it elapsed. An entry carrying the step first fills the occurrence it was recorded for — the stored occurrence it satisfied, when the tenant acted on a due item — and otherwise the first unfilled occurrence whose window holds its `occurredAt`; surplus entries in one window fill nothing else. Counting entries instead, three readings on Monday would cancel a missed Tuesday and the tally would understate the gaps an adviser most needs to see. `propagate-c71-interface-decisions` adopted this matching in its task 3.1 and built it as the per-occurrence derivation (`src/lib/rules/occurrences.ts`), so the tally and the overview share one definition by construction.

**One-off obligations count by their stored state.**
`notify_landlord`, `declare_reservation` and follow-ups are materialised anyway: due on their `dueOn`, recorded if `done`, missed if `elapsed`, excluded if `dismissed`, not yet due while open and in the future.

**Days are device-local, weeks run Monday to Sunday.**
German convention, and the same local time the playbook's `atTimes` are read in. A case's range runs from the earliest of `noticedOn`, `createdAt` and its earliest entry's `occurredAt` to `today`; days outside it are drawn as outside the case.

**Five weeks per page, paged rather than scrolled.**
Seven 40 px squares with 4 px gaps take 304 px of the 328 px a 360 px viewport leaves inside 16 px margins. Five rows keep the card to roughly a third of a phone screen. Older weeks come in five-week pages, by horizontal swipe and by *ältere/neuere Wochen* buttons, since WCAG 2.2 requires a single-pointer alternative to a swipe. Only the visible page is rendered; the derivation runs over the case once and is grouped, which is cheap at the scale a pilot reaches (hundreds of occurrences, not millions).

**Symbols and colour per state.**
All recorded ✓, some ◐, none ✗, nothing due empty, entry made as a small dot in the corner. Colours come from the visual-design tokens, with missed the loudest, matching the badge's elapsed. Each square is a button whose accessible name reads e.g. *Mo 22.09.: 1 von 2 erfasst, 2 Einträge*; the wording lives in the string resource.

**The day sheet is a dialog; the entry view is a route.**
The sheet opens over the home screen and closes back to it. An entry opens at its own read-only route, so the browser's back returns to the home screen with the sheet reopened for that day, and a correction link is an ordinary link to another entry's route. A second dialog stacked on the first was the alternative; it breaks the back button, which is how people leave a detail on a phone.

**The entry view reuses what the case file already renders.**
Both timestamps, the late marker (over 48 hours), values, the attachment notice and correction markers already exist in `src/lib/case-file/render.ts` as rules. The entry view applies the same rules in the app's components rather than inventing its own, so the in-app reading and the file reading of one entry say the same thing.

## Risks / Trade-offs

- [The overview and the step tally drift apart if either stops using the shared derivation] → Both read `src/lib/rules/occurrences.ts`; the summing test in task 1.4 fails the moment they disagree.
- [An in-app entry view becomes a de-facto case view by repeated tapping] → No list, no next/previous between entries, no search; the only ways in are a day and a correction link. The `case-management` requirement records the limit.
- [A photo thumbnail from base64 data is heavy on a long case] → Only the open day's thumbnails are decoded; the overview itself draws none.
- [Device clock or time-zone changes shift which day an entry falls on] → Accepted; the same device-local time governs the playbook's schedule. The case's existing clock-inconsistency flag still applies.
- [Five weeks hides an older bad stretch] → The pages are one gesture or tap away, and the case file shows everything.

## Migration Plan

None. The overview derives from data that already exists; no stored field, case-file field or endpoint changes. Rolling back removes the card and the views.
