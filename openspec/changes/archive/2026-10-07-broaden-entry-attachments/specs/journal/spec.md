# Spec Delta

## MODIFIED Requirements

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
