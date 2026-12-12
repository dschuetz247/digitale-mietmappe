## Purpose

Records what happened and when, append-only, with two timestamps on every entry so the gap between an event and its recording is visible rather than hidden.

**One entry form, one free-text field (C70).** Every kind shares a `text` field that carries the substance — including who was told what, which was its own entity before C70.

## ADDED Requirements

### Requirement: Add an entry of any kind
The system SHALL let a tenant add an entry of kind `note`, `measurement`, `ventilation`, `attachment`, `communication` or `correction` to the open case, with a tenant-supplied `occurredAt` and a free-text `text` field available to every kind. `occurredAt` SHALL NOT be in the future.

#### Scenario: Adding an entry
- **WHEN** a tenant records that they aired the bedroom, stating when
- **THEN** the entry is saved with their `occurredAt`, a system `recordedAt`, and the working copy is written immediately

#### Scenario: A future occurrence is refused
- **WHEN** a tenant sets `occurredAt` to tomorrow
- **THEN** the save is refused with a clear message

### Requirement: recordedAt is system-set and immutable
The system SHALL set `recordedAt` at save from the device clock, and SHALL NOT expose any code path that edits it.

#### Scenario: Recording something that happened days ago
- **WHEN** a tenant records on the 14th an event they state happened on the 9th
- **THEN** `occurredAt` is the 9th, `recordedAt` is the 14th, and both are kept

### Requirement: Corrections are new entries, never edits
The system SHALL implement a correction as a new entry of kind `correction` carrying `correctsEntryId`. The original SHALL remain and both SHALL display a marker pointing at the other. No entry SHALL be updated in place.

Because this build has no case view, the entry form SHALL provide a picker over the case's existing entries so a tenant can choose what they are correcting.

#### Scenario: Correcting an earlier entry
- **WHEN** a tenant picks an earlier entry and records a correction to it
- **THEN** a new entry is created referencing it, both remain visible, and each carries a marker linking to the other

#### Scenario: Correcting a correction
- **WHEN** a tenant corrects an entry that is itself a correction
- **THEN** it is permitted and the chain displays in order

### Requirement: Show how late an entry was recorded
The system SHALL display both timestamps on every entry, and SHALL show a neutral marker where they differ by more than 48 hours.

#### Scenario: An entry recorded five days late
- **WHEN** an entry's `occurredAt` and `recordedAt` differ by five days
- **THEN** it displays with a neutral "recorded 5 days after" marker rather than being hidden or flagged as suspect

### Requirement: An entry may carry a follow-up date
The system SHALL let any entry carry an optional `followUpOn` date, which SHALL raise a due item on that date labelled with that entry's own text so the tenant knows what they were returning to.

#### Scenario: A promised repair date
- **WHEN** a tenant records that the landlord promised a repair by 14 April and sets that as the follow-up date
- **THEN** a due item appears on 14 April carrying that entry's text

#### Scenario: A deadline the tenant set
- **WHEN** a tenant records a letter giving the landlord two weeks and sets the follow-up accordingly
- **THEN** it behaves identically — there is no separate mechanism for the two cases
