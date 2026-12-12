These tasks are a delta on the build plan in `propose-mieter-buddy-specification/tasks.md`, which has not started. Where a task below changes work already listed there, it names the task it supersedes. Requirements are in this change's delta specs; the how is in `design.md`.

## 1. Interface language

- [x] 1.1 Create the single string resource, organised by screen, holding every user-facing string as a whole sentence — including every refusal a tenant can see (the store keeps its own internal refusal; the text the tenant reads is looked up in the resource by that refusal), the page description, and the sign-in screen's reminder question — and verify no German literal remains anywhere else in the source — a grep for German-only characters and for the product's own vocabulary outside that file returns nothing — and a walkthrough of every screen, including each refusal, finds no English (C76)
- [x] 1.2 Write the counted and inflected variants as complete sentences selected by count or state, never assembled from a fragment plus a number, and verify the one-entry and one-day cases read correctly rather than as *1 Einträge*
- [x] 1.3 Apply German number, date and time conventions in the interface — decimal comma, `TT.MM.JJJJ`, 24-hour clock — and verify a measurement of 18.5 °C renders as `18,5 °C` while the stored value is unchanged
- [x] 1.4 Review every string for the neutral register, recording an exception beside any legal wording that cannot avoid a form of address, and verify no string contains *Sie* or *du* in any case form except those recorded
- [x] 1.5 Recast the bundled playbook's step labels and hints and the rule set's labels in German in the neutral register, in their own versioned files, keeping every sourced figure and its source; bump `playbookVersion` and `ruleSetVersion` from `2027-03-01.2`, before the pilot opens; and verify a proofreader can read both files end to end alongside the string resource (C76)
- [x] 1.6 Derive a case's obligations only against the rule-set version it is pinned to — today the engine uses the bundled rules and stamps the pinned version on the result — and refuse to open a case pinned to a version the application does not carry, naming that version and changing nothing; verify a case pinned to `2027-03-01.2` is refused once only the new version is bundled, and that no obligation is ever stamped with a version other than the one that produced it (C76)

## 2. Entry types and the communication fields

- [x] 2.1 Present the seven entry types named for the act — Messung, Lüften, Foto, Eingehende Nachricht, Ausgehende Nachricht, Notiz, Korrektur — over the six stored kinds, and verify a *Foto* entry stores kind `attachment` and the word *Anhang* appears nowhere a tenant can see. Supersedes the kind selector in task 5.1 of the in-flight change
- [x] 2.2 Keep the free-text field in the same position across every type and preserve what is written when the type changes, and verify switching from Messung to Korrektur mid-entry loses nothing
- [x] 2.3 Add `direction` and `counterparty` to `Entry`, required on kind `communication` and not requested on any other, and verify the store rejects a `communication` missing either
- [x] 2.4 Refuse a save with no counterparty with a message that says why rather than that a field is empty, and verify the refusal marks the field, moves focus to it, and clears as soon as a name is entered
- [x] 2.5 Offer the counterparty names already used in the open case as the tenant types, accepting any name not among them, and verify both a repeated party and a party new to the case are stored exactly as typed
- [x] 2.6 Build the correction picker as a history list over every entry in the case, newest first, showing date, type and opening words, and verify a case carrying months of entries omits none for age

## 3. The series tally and the step row

- [x] 3.1 Implement the per-occurrence derivation — every occurrence of each recurring step from the schedule up to the injected `today`, each entry carrying the step filling at most one occurrence: the one it was recorded for when the tenant acted on a due item, otherwise the first unfilled occurrence whose window (from its due time until the next occurrence falls due) holds its `occurredAt` — and the tally as counts over it: recorded as filled occurrences, gaps as expected minus recorded; verify unit tests confirm a once-daily step with three readings on Monday and none on Tuesday shows one gap, and that no historical obligation is materialised to produce it
- [x] 3.2 Present each recurring step as one row carrying its label, its hint shown rather than collapsed, its current occurrence and its tally, and verify a case with over a hundred occurrences shows the same row count as one in its first week
- [x] 3.3 Put the occurrence history behind a disclosure on that row, listing dates and whether each was recorded, and verify the gaps appear there marked as not recorded
- [x] 3.4 Order step rows with the non-recurring obligations by when the actionable occurrence falls due, and verify an elapsed non-recurring obligation still sorts ahead of everything open

## 4. The elapsed split

- [x] 4.1 Keep the derivation function unchanged — it continues to answer what is true, with no knowledge of which screen is asking — and verify its existing unit tests pass untouched
- [x] 4.2 Filter at the home screen only: non-recurring elapsed obligations stay indefinitely, an elapsed occurrence of a recurring step leaves once the next falls due and is counted in that step's gaps, and verify a case with thirty missed readings still shows an elapsed reservation of rights as a row of its own
- [x] 4.3 Ensure no code path re-labels an elapsed occurrence as done or satisfied, and verify a test asserts recorded and gap counts are reported separately everywhere they appear
- [x] 4.4 Give the case file the unfiltered answer, stating gaps as gaps and separately from satisfied obligations, and verify an exported file for a case with missed occurrences names every one of them

## 5. Erasure

- [x] 5.1 Add unsubscribe-and-erase inside the application, behind a typed confirmation, deleting the stored address and ending the pairing, and verify the record on the device survives it and can still be exported
- [x] 5.2 Word the two erasures so neither can be read as doing the other's work, each naming what it leaves alone, and verify both appear as separate actions with distinct confirmations

## 6. Case file

- [x] 6.1 Carry `direction` and `counterparty` into both the rendered body and the machine-readable block, and verify a round trip through export and re-open preserves them
- [x] 6.2 Render the body in German with German conventions while the machine-readable block keeps ISO 8601 and the stored field names, and verify the reader accepts a file whose entries carry neither new field

## 7. Reconciliation

- [x] 7.1 Fold these deltas into `propose-mieter-buddy-specification` if that change is still in flight when the build starts, so one task list governs the build, and verify `openspec validate --strict` passes for whichever change survives — *Not folded: the project owner chose on 29 Sep 2026 to keep this change separate from `propose-mieter-buddy-specification`; `openspec validate --strict` passes for both.*
- [x] 7.2 Confirm the interface conforms to `platform-storage`'s existing requirement to state plainly that a connection is needed to load and to sign in, and verify no screen implies offline capability — the prototype breached this and it is the kind of claim that reappears
