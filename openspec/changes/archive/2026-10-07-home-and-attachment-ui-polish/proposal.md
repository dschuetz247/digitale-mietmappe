# Proposal

## Why

The home screen's due cards show everything at once: label, state, hint, tally, actions, history and rule disclosures. With a few steps running, the list becomes a long wall of text that has to be scrolled through to see what is due. Separately, the entry form's attachment field renders as the browser's bare file input. On the dark theme that looks like a line of text, not a control, so tenants don't see that they can tap it to choose a file.

## What Changes

- Due cards on the home screen (playbook-step rows and non-recurring obligation cards) become collapsible. Every card **starts collapsed** on every visit. The open/closed state is held in memory only, never persisted.
- A collapsed card shows only what's needed to see what is due: label, state, due date and, for a recurring step, the series tally.
- An expanded card shows the hint, then the actions (`Erledigen`, `Trifft nicht zu`), then the history and rule-basis disclosures. **The actions are reachable only from the expanded card**, so a tenant who decides to act on a step has the hint in front of them at that moment.
- **BREAKING (spec):** the playbooks rule "The hint SHALL be shown, not collapsed behind a control" is refined. The hint may be hidden by default, but acting on a step requires opening the card that shows it. The rationale (the hint must be read at the moment of recording) is kept; how it is enforced changes, from "always visible" to "unavoidable on the way to acting".
- The entry form's file field gets a clearly visible button (`Datei auswählen`) that opens the device's own file picker. The native input stays, hidden. Accepted types, the 25 MB limit, the non-evidential notice and the no-camera-access rule are all unchanged.
- The day overview card ("Übersicht") is **not** changed.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `playbooks`: "Show what to record, with its guidance, where the work happens". The hint is no longer required to be visible without opening anything. Instead, acting on a step requires opening its card, where the hint is shown above the action.
- `evidence-capture`: "Attach images and PDFs from the device". Adds that files are chosen through a visibly labelled button that opens the device's own picker, rather than a control that reads as text.

## Impact

- `src/components/due-list.tsx`: card structure, collapse state, and moving the actions into the expanded part.
- `src/components/entry-form.tsx`: visible picker button over a hidden file input (same pattern as `src/components/case-file-actions.tsx`).
- `src/lib/strings/de.ts`: new German strings for the card toggle and the picker button.
- New component tests under `src/components/__tests__/`.
- No change to stored data, IndexedDB schema, case file format, or the backend.
