## Purpose

Derives the dates the tenant is shown from a versioned rule set, deterministically, because a wrong date reaching a real tenant is the project's most severe risk — and since C70 it is a risk carried without counsel sign-off.

## ADDED Requirements

### Requirement: Derive obligations deterministically from the rule set
The system SHALL derive obligations from case state and a pinned rule-set version through a pure function taking an injected `today`. There SHALL be no model, no heuristic, no randomness and no wall-clock read inside the derivation. The same case state and rule-set version SHALL always produce the same obligations.

#### Scenario: The same inputs produce the same dates
- **WHEN** the derivation runs twice over identical case state, rule-set version and injected `today`
- **THEN** it produces identical obligations

### Requirement: Every obligation records the rule-set version that produced it
Each obligation SHALL carry the rule-set version that produced its date, and SHALL display it alongside the rule's `basis` and `note` on request. Obligations SHALL NOT be re-derived against a newer rule set.

This is how the product shows *what to do* without advising *what the tenant is entitled to*, and since C70 it is one of only three mitigations left on that risk.

#### Scenario: A date is challenged later
- **WHEN** a tenant or adviser asks where a date came from
- **THEN** the obligation shows its rule-set version, the statutory basis the rule cites, and the note stating the period is a product prompt rather than a statutory one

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
An obligation with `dueOn` in the past and state `open` SHALL become `elapsed`, and SHALL remain visible on the home screen and in the case file. The system SHALL NOT auto-dismiss or conceal one.

#### Scenario: A deadline that passed
- **WHEN** a `notify_landlord` obligation falls due and is not satisfied
- **THEN** it becomes `elapsed` and remains visible to the tenant and in the case file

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

#### Scenario: The home screen
- **WHEN** a tenant opens the app with a case that has elapsed, open and satisfied obligations
- **THEN** all appear in that order in one place
