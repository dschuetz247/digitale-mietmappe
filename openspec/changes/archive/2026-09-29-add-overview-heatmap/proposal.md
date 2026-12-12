## Why

C71 bounded the home screen — one row per step with a tally — so a three-month case shows what a three-day case shows. What that gave up is any sight of the record's shape: whether gaps cluster in one bad week or spread thinly, and where the entries are. C78 adds an overview of days that shows exactly that at a glance, and lets a tenant open a day and an entry to see what is there, which C70 had ruled out by having no in-app case view at all.

## What Changes

- **An overview card opens the home screen:** one square per day, seven to a row, five weeks visible, older weeks by swiping or by buttons. Each square says whether everything due that day was recorded, some, none, or nothing was due, and whether any entry was made — by symbol as well as colour. The card is the same size however long the case has run.
- **It is derived, never stored.** A day's counts come from the same per-occurrence derivation as the step tally; no historical obligation is materialised to draw it.
- **Tapping a day opens a read-only sheet** of that day's due occurrences, marked recorded or not, and that day's entries.
- **Tapping an entry opens it read-only:** both timestamps, late marker, text, values, attachments, correction links both ways.
- **A missed day shows only.** Nothing in the overview records, satisfies or edits anything.
- **C70's "no in-app case view" is narrowed, deliberately:** the app now shows a day and a single entry. There is still no case list and no full in-app chronology; the case file remains the complete view.
- **Not in this change:** the demo (C75). The overview is built in the look `apply-one-x-visual-design` defines.

## Capabilities

### New Capabilities
- `case-overview`: the day overview on the home screen, its derivation, the read-only day sheet and entry view, and the limits of what the in-app view shows.

### Modified Capabilities
- `case-management`: states where the in-app view now stops — a day and a single entry, never a case list or a full chronology — as a requirement rather than only as purpose text.

## Impact

- **Code:** a per-day derivation over the schedule, the case, the entries and the one-off obligations, alongside the rule engine; a new overview component at the top of the home screen (`src/components/case-workspace.tsx`); a day sheet and a read-only entry view. The derivation function in `src/lib/rules/engine.ts` and the store's append-only invariants are unchanged.
- **Dependencies:** `propagate-c71-interface-decisions` — its task 3.1 builds the step-tally derivation this overview must agree with, and its string resource holds the overview's text. `apply-one-x-visual-design` — the overview uses its tokens, badge and card, and must meet its contrast and target-size requirements.
- **Spec purpose text:** `case-management`'s purpose says there is no in-app case view. It becomes stale when this change is archived and is corrected then.
- Sources: `docs/mieter-buddy-master.md` C78, `docs/changelog-detail.md` C78, `docs/detail-ex-10-requirements.md` MVP 34, FR-OVW and §3, `docs/detail-mvp-build-shape.md` §1.
