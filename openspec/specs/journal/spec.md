# journal Specification

## Purpose

Records what happened and when, append-only, with two timestamps on every entry so the gap between an event and its recording is visible rather than hidden.

**One entry form, one free-text field (C70).** Every kind shares a `text` field that carries the substance — including who was told what, which was its own entity before C70.

## Requirements

### Requirement: Add an entry of any kind
The system SHALL let a tenant add an entry of kind `note`, `measurement`, `ventilation`, `attachment`, `communication` or `correction` to the open case, with a tenant-supplied `occurredAt` and a free-text `text` field available to every kind. `occurredAt` SHALL NOT be in the future.

**The tenant SHALL NOT be shown the stored kind.** The selector SHALL offer seven types named for what the tenant did — *Messung*, *Lüften*, *Foto*, *Eingehende Nachricht*, *Ausgehende Nachricht*, *Notiz*, *Korrektur* — over the six stored kinds, which do not change in this build. *Foto* stores `attachment`; both *Nachricht* types store `communication`, separated by `direction`. The word *Anhang* SHALL NOT appear as a type: it names the data model rather than the act, and a tenant photographing a wall does not look for it.

One form SHALL serve all seven types, with the selector swapping the fields beneath it. The free-text field SHALL keep its position across every type, because it is the one field every type shares. Which types offer a file field, and which files each takes, is defined in `evidence-capture`.

#### Scenario: Adding an entry
- **WHEN** a tenant records that they aired the bedroom, stating when
- **THEN** the entry is saved with their `occurredAt`, a system `recordedAt`, and the working copy is written immediately

#### Scenario: A future occurrence is refused
- **WHEN** a tenant sets `occurredAt` to tomorrow
- **THEN** the save is refused with a clear message

#### Scenario: Attaching a photograph of the defect
- **WHEN** a tenant chooses the type *Foto* and attaches an image
- **THEN** the entry is stored with kind `attachment`, and the tenant is never shown the word *Anhang*

#### Scenario: A note with a file
- **WHEN** a tenant chooses the type *Notiz*, writes a note and attaches a file
- **THEN** the entry is stored with kind `note` and carries the file

#### Scenario: Switching type mid-entry
- **WHEN** a tenant changes the type after writing into the free-text field
- **THEN** the conditional fields change and what they have already written is kept

### Requirement: recordedAt is system-set and immutable
The system SHALL set `recordedAt` at save from the device clock, and SHALL NOT expose any code path that edits it.

#### Scenario: Recording something that happened days ago
- **WHEN** a tenant records on the 14th an event they state happened on the 9th
- **THEN** `occurredAt` is the 9th, `recordedAt` is the 14th, and both are kept

### Requirement: Corrections are new entries, never edits
The system SHALL implement a correction as a new entry of kind `correction` carrying `correctsEntryId`. The original SHALL remain and both SHALL display a marker pointing at the other. No entry SHALL be updated in place.

Because this build has no case view, the entry form SHALL provide a picker over the case's existing entries so a tenant can choose what they are correcting. That picker SHALL list every entry in the case, newest first, each showing its date, its type and the opening words of its text. It is the only place in this build where a tenant sees their own history, so it SHALL be built as a history list that happens to be selectable rather than as a minimal chooser.

#### Scenario: Correcting an earlier entry
- **WHEN** a tenant picks an earlier entry and records a correction to it
- **THEN** a new entry is created referencing it, both remain visible, and each carries a marker linking to the other

#### Scenario: Correcting a correction
- **WHEN** a tenant corrects an entry that is itself a correction
- **THEN** it is permitted and the chain displays in order

#### Scenario: Finding an entry from months ago
- **WHEN** a tenant opens the picker on a case carrying months of entries
- **THEN** every entry is listed newest first with its date, type and opening words, and none is omitted for age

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

### Requirement: A communication records its direction and its counterparty
An entry of kind `communication` SHALL carry `direction`, one of incoming or outgoing, and `counterparty`, the party at the other end. Both SHALL be required on that kind and SHALL NOT be requested on any other.

The system SHALL refuse to save a `communication` without a counterparty, and the refusal SHALL say why rather than only that a field is empty: a message that does not record who sent it or who it went to evidences nothing. Where the exchange was spoken, the name of the organisation SHALL be sufficient.

`counterparty` SHALL be free text in this build, and the system SHALL offer the counterparty names already used in the open case as the tenant types. It SHALL NOT reject a name that does not match an existing one, because the tenant may be writing to someone new. Variant spellings of one party are an accepted cost of this build — see the design document for what that defers.

#### Scenario: Recording a letter to the landlord
- **WHEN** a tenant records an outgoing message to their Hausverwaltung
- **THEN** the entry stores `direction` outgoing and the counterparty name, and both appear against that entry in the case file

#### Scenario: Saving without a counterparty
- **WHEN** a tenant tries to save a message having named no counterparty
- **THEN** the save is refused, the field is marked, and the message explains that a message with no named party evidences nothing

#### Scenario: A party already used in this case
- **WHEN** a tenant begins typing a counterparty they have corresponded with before in this case
- **THEN** the names already used are offered, and choosing one records it exactly as before

#### Scenario: A party new to the case
- **WHEN** a tenant names a trade firm that appears nowhere in the case yet
- **THEN** it is accepted without complaint and becomes available for later entries

#### Scenario: Direction is not asked where it has no meaning
- **WHEN** a tenant records a measurement or a note
- **THEN** neither direction nor counterparty is requested or stored

### Requirement: A photograph records its room
An entry of kind `attachment` (the type *Foto*) SHALL carry `room`, the room or place the photograph shows, as free text of 1 to 80 characters. It SHALL be required on a new entry of that kind and SHALL NOT be requested on any kind other than *Foto*, *Messung* and *Lüften*.

The system SHALL refuse to save a new *Foto* entry without a room, and the refusal SHALL say why rather than only that a field is empty: a photograph whose place is not recorded cannot be matched to the wall it shows or to the measurements taken there.

The room SHALL be free text, and the system SHALL offer the rooms already used in the open case — on measurements, ventilation and photographs — as the tenant types. It SHALL NOT reject a room that does not match an existing one.

A *Foto* entry recorded before this requirement, or read from a case file exported before it, SHALL remain valid without a room. It SHALL be shown and exported exactly as before, with no room line and no placeholder.

#### Scenario: Recording a photograph of the bedroom wall
- **WHEN** a tenant chooses *Foto*, attaches an image and enters "Schlafzimmer" as the room
- **THEN** the entry is stored with kind `attachment` and room "Schlafzimmer", and the room appears with that entry in the entry view, in the day sheet and in the case file

#### Scenario: Saving a photograph without a room
- **WHEN** a tenant tries to save a *Foto* entry having named no room
- **THEN** the save is refused, the field is marked, and the message explains that a photograph without a recorded room cannot be matched to the wall it shows

#### Scenario: A room already used in this case
- **WHEN** a tenant begins typing a room already recorded on a measurement in this case
- **THEN** that room is offered, and choosing it records it exactly as before

#### Scenario: A room new to the case
- **WHEN** a tenant names a room that appears nowhere in the case yet
- **THEN** it is accepted without complaint and becomes available for later entries

#### Scenario: An older photograph without a room
- **WHEN** a case file exported before this requirement, holding a *Foto* entry without a room, is opened
- **THEN** it opens without refusal, and the entry is shown and exported without a room line

#### Scenario: Room is not asked where it has no meaning
- **WHEN** a tenant records a note or a message
- **THEN** no room is requested or stored
