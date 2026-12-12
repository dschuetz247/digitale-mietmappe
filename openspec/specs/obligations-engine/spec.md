# obligations-engine Specification

## Purpose

Derives the dates the tenant is shown from a versioned rule set, deterministically, because a wrong date reaching a real tenant is the project's most severe risk — and since C70 it is a risk carried without counsel sign-off.

## Requirements

### Requirement: Derive obligations deterministically from the rule set
The system SHALL derive obligations from case state and a pinned rule-set version through a pure function taking an injected `today`. There SHALL be no model, no heuristic, no randomness and no wall-clock read inside the derivation. The same case state and rule-set version SHALL always produce the same obligations.

#### Scenario: The same inputs produce the same dates
- **WHEN** the derivation runs twice over identical case state, rule-set version and injected `today`
- **THEN** it produces identical obligations

### Requirement: Every obligation records the rule-set version that produced it
Each obligation SHALL carry the rule-set version that produced its date, and SHALL display it on request alongside the rule's `basis` and `note`. A rule's `basis` SHALL state that the rule set is fictional and SHALL NOT cite a statute, a court decision or any other legal source. Neither the basis nor the note SHALL say what the tenant is entitled to. Obligations SHALL NOT be re-derived against a newer rule set.

This is how the product shows *what to do* without advising *what the tenant is entitled to*. Citing a statute beside a date was meant to show that the date comes from a rule rather than the product's judgement (C70). Shown to visitors who have not been told what the product is, a citation reads as legal advice. Calling the rule set fictional makes the same point without the misreading.

#### Scenario: A date is challenged later
- **WHEN** a tenant or adviser asks where a date came from
- **THEN** the obligation shows its rule-set version, the basis "Fiktives Regelwerk", and the note stating the period is a product prompt

#### Scenario: No legal citation anywhere
- **WHEN** any obligation's details are shown on screen or in an exported case file
- **THEN** no text in them cites a statute or other legal source

#### Scenario: A case pinned to a rule set the application does not carry
- **WHEN** a case is opened whose pinned rule-set version is not bundled with the application
- **THEN** it is refused with that version named, nothing is changed, and nothing is re-derived against the bundled rule set

### Requirement: Two rules are derived, and everything else is authored or set
The rule set SHALL derive exactly two obligations: `notify_landlord` on case creation, and `declare_reservation` once, after the landlord is recorded as notified. Playbook steps and tenant-set follow-ups SHALL produce the rest.

The automatic chase of a lapsed repair promise was removed at C70. It is now a tenant-set follow-up, which is a reduction: the delay evidence depends on the tenant remembering to set a date.

#### Scenario: A new case
- **WHEN** a case is created
- **THEN** a `notify_landlord` obligation exists, due the rule's offset after creation

#### Scenario: The reservation is generated once
- **WHEN** the landlord is recorded as notified, and later the reservation obligation is satisfied
- **THEN** the reservation obligation was generated once and is never regenerated

### Requirement: A follow-up date raises a due item carrying its entry's text
Where an entry carries `followUpOn`, the system SHALL raise a `follow_up` obligation on that date, labelled with that entry's own text and referencing it, so the tenant knows what they were returning to.

#### Scenario: Following up a promised repair
- **WHEN** an entry recording a promised repair carries a follow-up date of 14 April
- **THEN** a due item appears on 14 April carrying that entry's text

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

### Requirement: Satisfying an obligation requires a linked entry
The system SHALL require the entry that satisfies an obligation to be linked to it, and SHALL permit one entry to satisfy more than one obligation.

#### Scenario: One entry satisfying two obligations
- **WHEN** a single entry satisfies both a playbook step and a follow-up
- **THEN** both are marked done and both link to that entry

### Requirement: Recompute on exactly five triggers
The system SHALL recompute obligations on case creation, on a case file being opened, on an entry being added, on an obligation being satisfied, and on application start.

#### Scenario: Opening a file recomputes
- **WHEN** a tenant opens a case file saved a fortnight ago
- **THEN** obligations are recomputed against today, so anything that fell due meanwhile shows as elapsed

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
