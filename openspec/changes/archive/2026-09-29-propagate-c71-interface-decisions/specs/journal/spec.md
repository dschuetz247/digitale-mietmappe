## MODIFIED Requirements

### Requirement: Add an entry of any kind
The system SHALL let a tenant add an entry of kind `note`, `measurement`, `ventilation`, `attachment`, `communication` or `correction` to the open case, with a tenant-supplied `occurredAt` and a free-text `text` field available to every kind. `occurredAt` SHALL NOT be in the future.

**The tenant SHALL NOT be shown the stored kind.** The selector SHALL offer seven types named for what the tenant did — *Messung*, *Lüften*, *Foto*, *Eingehende Nachricht*, *Ausgehende Nachricht*, *Notiz*, *Korrektur* — over the six stored kinds, which do not change in this build. *Foto* stores `attachment`; both *Nachricht* types store `communication`, separated by `direction`. The word *Anhang* SHALL NOT appear as a type: it names the data model rather than the act, and a tenant photographing a wall does not look for it.

One form SHALL serve all seven types, with the selector swapping the fields beneath it. The free-text field SHALL keep its position across every type, because it is the one field every type shares.

#### Scenario: Adding an entry
- **WHEN** a tenant records that they aired the bedroom, stating when
- **THEN** the entry is saved with their `occurredAt`, a system `recordedAt`, and the working copy is written immediately

#### Scenario: A future occurrence is refused
- **WHEN** a tenant sets `occurredAt` to tomorrow
- **THEN** the save is refused with a clear message

#### Scenario: Attaching a photograph of the defect
- **WHEN** a tenant chooses the type *Foto* and attaches an image
- **THEN** the entry is stored with kind `attachment`, and the tenant is never shown the word *Anhang*

#### Scenario: Switching type mid-entry
- **WHEN** a tenant changes the type after writing into the free-text field
- **THEN** the conditional fields change and what they have already written is kept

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

## ADDED Requirements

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
