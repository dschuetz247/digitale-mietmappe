## ADDED Requirements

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
