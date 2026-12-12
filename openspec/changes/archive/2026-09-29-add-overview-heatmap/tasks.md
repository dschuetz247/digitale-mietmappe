These tasks assume `propagate-c71-interface-decisions` and `apply-one-x-visual-design` are built first, whose task 3.1 built the per-occurrence derivation this change's `design.md` describes. Requirements are in `specs/case-overview/spec.md` and `specs/case-management/spec.md`; the how is in `design.md`.

## 1. Derivation

- [x] 1.1 Use the per-occurrence derivation `propagate-c71-interface-decisions` built (`src/lib/rules/occurrences.ts`) — every occurrence of every recurring step from the case's start to an injected today, each marked recorded, missed or not yet due, with each entry filling at most one occurrence: the one it was recorded for when the tenant acted on a due item, otherwise the one whose window holds its `occurredAt` — extending it only where the overview needs more, and verify unit tests for a twice-daily step with a surplus reading on one day and a missed reading on the next count one gap, not zero
- [x] 1.2 Add the one-off obligations by stored state — done recorded, elapsed missed, dismissed excluded, open and future not yet due — and verify a dismissed follow-up appears in no day's counts
- [x] 1.3 Group the occurrences and the entries by device-local day over the case's range, Monday-first weeks, into the four states plus the entry-made marker, and verify a day with only a note reads *nothing due* with an entry, and today at 14:00 does not count the 20:00 reading as missed
- [x] 1.4 Compute the step tally as a count over the same occurrences, and verify a test asserting that each step's recorded and missed occurrences summed over all days equal its tally
- [x] 1.5 Verify with a test that running the derivation leaves the obligations store unchanged — no obligation beyond each step's current and next occurrence and the one-offs — *The derivation writes nothing (tested). The store still holds every past occurrence the engine materialises; reconciling that with `playbooks` is the separate follow-up the project owner chose on 29 Sep 2026.*

## 2. Overview card

- [x] 2.1 Build the overview card at the top of the home screen — seven squares per row, five weeks, current week last, days outside the case marked as such — and verify at a 360 px viewport that squares are at least 40 × 40 CSS px with 4 CSS px gaps and the card's height is the same for a 3-day and a 90-day case
- [x] 2.2 Give each state its symbol and colour from the visual-design tokens and each square an accessible name with the date and counts from the string resource, and verify in greyscale that every state reads from its symbol and a screen reader announces e.g. *1 von 2 erfasst*
- [x] 2.3 Add five-week paging by horizontal swipe and by *ältere/neuere Wochen* buttons, rendering only the visible page, and verify both reach the case's first week and neither goes past today

## 3. Day sheet and entry view

- [x] 3.1 Open a read-only sheet on tapping a day, listing its due occurrences marked recorded or not recorded and its entries by `occurredAt` with time, entry type, opening words and a photo thumbnail, and verify a missed day offers no control that records, satisfies, dismisses or edits anything
- [x] 3.2 Add a read-only entry route showing both timestamps, the late marker over 48 hours, text, values, attachments with the not-evidence and metadata notice, and correction links in both directions, applying the same rules as the case-file renderer, and verify the in-app view of an entry and its rendering in the case file state the same times, marker and correction links
- [x] 3.3 Make the browser's back from an entry return to the home screen with that day's sheet open, and verify the entry view offers no next/previous entry, list or search

## 4. Verification

- [x] 4.1 Walk through a seeded case of at least 60 days at a 360 px viewport, and verify the overview's gaps match the step tallies, every tap target meets the visual-design sizes, and no in-app path leads to a case list or a full chronology
