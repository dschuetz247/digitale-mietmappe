## MODIFIED Requirements

### Requirement: Elapsed obligations are never hidden
An obligation with `dueOn` in the past and state `open` SHALL become `elapsed`, and SHALL remain visible **in the record** — the case file and, for a recurring step, that step's own history. The system SHALL NOT auto-dismiss, conceal or re-label one, and SHALL NOT mark an elapsed obligation as done.

What the home screen keeps SHALL depend on whether the obligation comes round again:

- A **non-recurring** elapsed obligation — the notification, the reservation, a tenant-set follow-up — SHALL remain on the home screen indefinitely. Nothing else will ever raise it, so leaving it there is the only way it gets done.
- An elapsed **occurrence of a recurring step** SHALL leave the home screen once the next occurrence of that step falls due, and SHALL be counted as a gap in that step's tally. It SHALL NOT be marked done: missing a reading is not completing it, and for whoever reads the series later the gaps are the most load-bearing part of it.

Without this split a tenant who misses thirty readings finds the reservation of rights buried under them, which defeats the purpose of showing an elapsed obligation at all.

#### Scenario: A deadline that passed
- **WHEN** a `notify_landlord` obligation falls due and is not satisfied
- **THEN** it becomes `elapsed` and remains visible to the tenant and in the case file

#### Scenario: A missed reading once the next one is due
- **WHEN** the 08:00 occurrence of a twice-daily step is unsatisfied and the 20:00 occurrence falls due
- **THEN** the 08:00 occurrence leaves the home screen, is counted as a gap in that step's tally, and appears as not recorded in the step's history and in the case file

#### Scenario: A gap is never reported as done
- **WHEN** the case file is produced for a case with missed occurrences
- **THEN** those occurrences are stated as gaps, separately from the obligations that were satisfied, and never counted among them

#### Scenario: Many missed readings and one missed deadline
- **WHEN** a tenant has missed thirty recurring occurrences and the reservation obligation is also elapsed
- **THEN** the home screen shows the reservation, and the thirty are represented by the step's gap count rather than as thirty rows

### Requirement: Show everything due in one place
The system SHALL present the case's obligations together, elapsed first, then open by due date ascending, then done — each with its label, due date and rule-set version.

**Recurring steps SHALL be presented as one row per step, not one row per occurrence.** That row SHALL carry the current occurrence, which is the one that can be acted on, together with a tally of the whole series — how many occurrences were recorded out of how many fell due, and how many are gaps. The individual occurrences SHALL be reachable from that row rather than listed beside it.

This bounds the screen: a case running three months SHALL show the same number of rows as a case running three days. Obligations that do not recur SHALL continue to be presented one row each, because there are only ever a few of them.

#### Scenario: The home screen
- **WHEN** a tenant opens the app with a case that has elapsed, open and satisfied obligations
- **THEN** all appear in that order in one place

#### Scenario: A case running three months
- **WHEN** a case has accumulated over a hundred occurrences of a twice-daily step
- **THEN** the home screen shows one row for that step, carrying the current occurrence and the series tally, and the count of rows is unchanged from the case's first week

#### Scenario: Reaching the individual occurrences
- **WHEN** a tenant opens the history on a step's row
- **THEN** the occurrences are listed with their dates and whether each was recorded, including the gaps

### Requirement: Every obligation records the rule-set version that produced it
Each obligation SHALL carry the rule-set version that produced its date, and SHALL display it alongside the rule's `basis` and `note` on request. Obligations SHALL NOT be re-derived against a newer rule set.

This is how the product shows *what to do* without advising *what the tenant is entitled to*, and since C70 it is one of only three mitigations left on that risk.

#### Scenario: A date is challenged later
- **WHEN** a tenant or adviser asks where a date came from
- **THEN** the obligation shows its rule-set version, the statutory basis the rule cites, and the note stating the period is a product prompt rather than a statutory one

#### Scenario: A case pinned to a rule set the application does not carry
- **WHEN** a case is opened whose pinned rule-set version is not bundled with the application
- **THEN** it is refused with that version named, nothing is changed, and nothing is re-derived against the bundled rule set
