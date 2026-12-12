## Context

See `proposal.md` — Why. Two constraints from the landed specifications shape everything below.

`playbooks` requires that occurrences be computed from the schedule and the case, never from when a previous occurrence was satisfied, and that **only the current occurrence and the next be materialised**. `obligations-engine` requires the derivation to be a pure function of case state, rule-set version and an injected `today`, with no clock read and no heuristic inside it. A series tally that counts what was recorded and what was missed has to be produced without violating either.

The base build's code exists, but no participant case file exists yet, so nothing here is a migration in the usual sense.

## Goals / Non-Goals

**Goals:**
- Add the two communication fields without reintroducing an entity C70 removed.
- Produce a per-step tally and gap count without materialising historical obligations.
- Keep the elapsed split out of the derivation function, so the safety-critical path stays as testable as it is today.
- Make the German correctable by someone who does not read code.

**Non-Goals:**
- The visual treatment. Chosen during prototyping, a build-time choice, and not a decision the project owes (C68) — adopted separately at C77, outside this change.
- Grouping correspondence by party. The fields exist so it becomes possible; the grouping is not in this change.
- Growing `EntryKind`. The enum is fixed for this build by decision, not by accident.

## Decisions

**Seven presented types over six stored kinds, rather than a larger enum.**
The interface names the act; the store names the shape. *Foto* stores `attachment`; both *Nachricht* types store `communication` and are distinguished by `direction`. The alternative — growing `EntryKind` now — was rejected for this build because the enum is what the case file's machine-readable block is written against, and a file written by this build must still be readable by the next one. Growing it after the MVP costs a reader that tolerates both, which is cheap once; growing it now costs that same reader plus a decision taken under prototype pressure. Recorded as deliberately deferred, not overlooked.

**`direction` and `counterparty` are fields on `Entry`, not a fourth entity.**
C70 removed `Party` and `Communication` and collapsed four stories into one field; reintroducing an entity to hold a name would undo that for no gain this build can use. Two optional fields, required for one kind, keep the invariants untouched: entries stay append-only, an attachment still has a parent entry, and nothing gains a lifecycle. The cost is that a party is a string rather than a thing, which is exactly what the post-MVP party list fixes — and where `Party` may legitimately return, narrower than the one C63 specified.

**`counterparty` is free text with suggestions, and variant spellings are accepted.**
Three options were weighed. Normalising on save (casefold, strip honorifics) silently changes what the tenant wrote, which is wrong in a record whose value is that it reports what was actually entered. A party list picked from would prevent variants outright but is the post-MVP design, and building it now means building party management inside a build that deliberately has no case view. Suggesting names already used makes the consistent choice the easy one without enforcing it. The residue is real: *Brandt*, *Hausverwaltung Brandt* and *HV Brandt* will be three parties when grouping arrives, and the first grouping view will expose every variant a pilot produced. Accepted for a pilot of this size, and named in Risks.

**The series tally is derived, not materialised, and counted per occurrence.**
The expected occurrences of a step are already computable from its authored schedule, the case's `createdAt` and `promptAfterDays` — that is what `playbooks` requires of occurrence generation. Each occurrence has a window, from its due time until the next occurrence of the same step falls due — the moment `playbooks` makes it elapsed. **An entry carrying the step fills at most one occurrence: first the occurrence it was recorded for — the stored occurrence it satisfied, when the tenant acted on a due item — and only otherwise the first unfilled one whose window holds its `occurredAt`.** The first rule keeps the tally agreeing with what the home screen shows as done: a reading taken at 19:58 for the 20:00 occurrence would otherwise fall into the 08:00 window and leave 20:00 counted as a gap the tenant had visibly completed. Recorded is the count of filled occurrences; expected is the count the schedule produces up to the injected `today`; gaps are the difference.

Counting entries instead of occurrences was the first definition and was replaced: under it, three readings on Monday cancel a missed Tuesday, and the tally understates exactly the gaps an adviser most needs to see. No past obligation is stored to support the tally, so "only the current and the next are materialised" holds unchanged, and the tally stays a pure function of the same inputs the derivation already takes. The step history behind the row is the same per-occurrence list shown rather than counted, and `add-overview-heatmap`'s day overview is the same list grouped by day — one derivation, so the tally, the history and the overview cannot disagree.

**The elapsed split lives in presentation, not in derivation.**
The derivation continues to produce obligations and their states exactly as it does today; what changed is which of them the home screen keeps. Putting the rule in the pure function would make the safety-critical path depend on which screen is asking, and `obligations-engine` is one of the two places the requirements mandate unit tests. So the function answers *what is true*, and the home screen answers *what to show*: non-recurring elapsed stays, a recurring elapsed occurrence is folded into its step's gap count. The case file takes the unfiltered answer, which is what keeps "never hidden from the record" true.

**One resource file, whole sentences, no runtime assembly.**
Counted and inflected strings are the reason this needs stating rather than assuming. *"2 Einträge und 4 Tage fehlen"* cannot be built from a fragment plus a number without producing *"1 Einträge"*, and a proofreader cannot correct a sentence they never see whole. Each variant is held as a complete sentence selected by count or state, at the cost of a few more entries in the file. The alternative — interpolation with plural helpers — is cheaper to write and produces German nobody can review.

**Content and refusals are interface text too (C76).**
"Every user-facing string" had been read as screen labels. Three kinds of text fell outside that reading and are most of what a tenant reads: the bundled playbook's step labels and hints, the rule set's labels, and the store's refusals that reach the tenant. The playbook hints are recast rather than translated — they address the tenant as *you*, which the neutral register rules out, and their sourced figures must survive intact. Refusals stay in the store's own terms; what the tenant reads is looked up in the string resource by the refusal. Playbook and rule-set text stays in its own versioned files rather than moving into the string resource, because the version has to name the wording — a label held elsewhere could change without the version that claims to have produced it. Reasoning in `docs/changelog-detail.md` C76, indexed in `docs/mieter-buddy-master.md`.

Changing that wording bumps both versions, and that exposes a gap in the base build: the engine derives with whatever rules are bundled and stamps the case's pinned version on the result, which silently re-derives a case against a newer rule set — exactly what `obligations-engine` forbids. The rule adopted: derivation runs only against the version a case is pinned to, and a case pinned to a version the application does not carry is refused on opening, never re-derived. The bump lands before the pilot opens, so no participant file ever pins an English version; after that, a wording change means carrying the earlier version alongside.

**The case file renders German and stores ISO.**
The rendered body is read by an adviser, so it follows German conventions throughout; the machine-readable block is read by the application and keeps ISO 8601 timestamps and the stored field names. The two are already separate artefacts inside one file, so this costs nothing and keeps the file readable by the next build.

## Risks / Trade-offs

- **Variant spellings of one counterparty** → Suggestions from names already used in the case; accepted for this build and recorded as the first thing the post-MVP party list must resolve. The pilot's own files will show how often it actually happened, which is better evidence than guessing now.
- **The neutral register strains on legal wording** → The reservation-of-rights texts are the known case. An exception is permitted and recorded with the string rather than applied silently, so a reviewer can see where the rule was bent and why.
- **A required counterparty adds friction at the worst moment** → A tenant logging a phone call while standing in a hallway now has one more field. Mitigated by accepting the organisation's name alone and by suggesting what they have used before; the trade is deliberate, since a message with no named party evidences nothing and the entry would be worth little anyway.
- **The step row hides how bad a gap record is** → A tally reading "120 von 131" is easier to look past than 11 red rows. Mitigated by counting gaps separately rather than as a percentage, by keeping them in the case file unfolded, and by never letting a gap read as done. Worth watching in a walkthrough.
- **Derived tallies disagree with a hand count if an entry loses its `playbookStepId`** → The link is set when the entry is made from a due item and is the only thing tying an entry to a step; an entry recorded outside the prompt counts as a gap even though the tenant did the work. Named here because it is a real way for the record to understate a diligent tenant.

## Migration Plan

No participant case files exist, so there is nothing to migrate; internal test files pinned to `2027-03-01.2` are recreated after the version bump rather than carried. Two forward-compatibility points:

1. The case file reader tolerates `direction` and `counterparty` being absent, since a file written before this change cannot exist but a hand-edited one can.
2. When `EntryKind` grows after the MVP, the reader must accept both the collapsed form written by this build and the expanded form. That is the cost this change deliberately defers, and it belongs in the change that grows the enum.

## Open Questions

- **Who proofreads the German, and when.** The strings are in one resource for exactly this, but no reviewer is named. Recorded as an open point in the master; it does not change the specs or the approach.
- **Whether the pilot's own files show counterparty variants often enough to bring the party list forward.** Answerable from the pilot rather than before it.
