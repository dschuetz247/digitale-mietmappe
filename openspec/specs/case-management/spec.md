# case-management Specification

## Purpose

Lets a tenant start a case for a defect and carry it in one working copy at a time, so every other capability has a well-defined case to attach to.

**One case at a time (C70).** There is no case list and no full in-app chronology — the in-app view reaches the overview, a single day and a single entry (C78) — the tenant's own file storage holds their cases, and `export-backup` covers opening one and saving it back.

## Requirements

### Requirement: Start a case for a new defect
The system SHALL let a tenant create a case with a name (1–120 chars), a defect type, a location (1–80 chars) and the date the defect was noticed, all four required, and SHALL reject `noticedOn` set in the future. On creation the system SHALL pin the rule-set version and the bundled playbook version active at that moment, and the device's time zone, and generate the case's initial obligations.

**In this build `damp_mould` SHALL be the only selectable type.** The remaining types SHALL be shown as coming later and SHALL NOT be selectable. The type union stays whole so that offering another type later is a UI change plus a playbook, not a data migration.

#### Scenario: Successful case creation
- **WHEN** a signed-in tenant creates a case named "Damp in bedroom", type `damp_mould`, location "bedroom, north wall", noticed 2027-03-01
- **THEN** the case becomes the working copy, `ruleSetVersion` and `playbookVersion` are pinned, and a `notify_landlord` obligation exists due 3 days after creation

#### Scenario: Only one defect type is selectable
- **WHEN** a tenant opens the defect-type control
- **THEN** `damp_mould` is the only selectable option and the others are shown as coming later

#### Scenario: Invalid case is rejected
- **WHEN** a tenant submits the form with an empty name, or with `noticedOn` in the future
- **THEN** the save is blocked and the response names the offending field

#### Scenario: The time zone is pinned
- **WHEN** a tenant creates a case on a device set to `Europe/Berlin`
- **THEN** the case records `Europe/Berlin` and keeps it for its whole life

### Requirement: One case is open at a time
The system SHALL hold exactly one case as its working copy. Opening another case file SHALL replace it, subject to the warning in `export-backup`.

#### Scenario: Starting a case while one is open
- **WHEN** a tenant starts a new case while a working copy exists
- **THEN** they are warned that the open case will be replaced, and told how far its file is behind

### Requirement: Forget the working copy
The system SHALL let a tenant clear the working copy and the stored pairing in one action, behind a typed confirmation that states the action is irreversible.

The system SHALL NOT claim to delete the case file. That file is the tenant's, in their own storage, and the application cannot reach it — the confirmation SHALL say so rather than implying a deletion service exists.

**This action and the erasure of the stored address SHALL be presented as two distinct actions**, each naming what it does not touch. Clearing the device removes the working copy and the pairing and leaves nothing held elsewhere to delete; erasing the address — `reminders` — deletes what the provider holds and leaves the record on the device intact. Conflating them is the failure worth designing against, because only one of the two removes anything the provider is holding, and a tenant who wanted that and got the other has destroyed their own record for nothing.

#### Scenario: Forgetting the working copy
- **WHEN** a tenant confirms "forget everything" by typing the confirmation
- **THEN** the working copy and the pairing are cleared, and the tenant is told their case file is untouched and theirs to delete

#### Scenario: The two erasures side by side
- **WHEN** a tenant looks for a way to be forgotten
- **THEN** both actions are offered separately, each stating what it leaves alone, and neither is worded so that it could be read as performing the other

### Requirement: The in-app view stops at a day and an entry
The application SHALL show a case's record inside the application only as the overview of days, a single day, and a single entry, all read-only. It SHALL NOT show a list of cases or the case's full chronology; the case file SHALL remain the complete view of a case.

C70 removed the in-app case view entirely; C78 narrows that rather than reversing it. The file is what an adviser reads, and an in-app chronology would compete with it as the place the record is judged.

#### Scenario: Looking for the whole record
- **WHEN** a tenant wants to see every entry of the case in order
- **THEN** the application offers no in-app list of them, and exporting the case file is the way to see the whole record

#### Scenario: Looking for another case
- **WHEN** a tenant looks for a case other than the working copy
- **THEN** the application offers no list of cases, and opening a case file is the way to reach one
