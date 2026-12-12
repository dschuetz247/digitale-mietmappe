## Purpose

Lets a tenant start a case for a defect and carry it in one working copy at a time, so every other capability has a well-defined case to attach to.

**One case at a time (C70).** There is no case list and no in-app case view: the tenant's own file storage holds their cases, and `export-backup` covers opening one and saving it back.

## ADDED Requirements

### Requirement: Start a case for a new defect
The system SHALL let a tenant create a case with a name (1–120 chars), a defect type, a location (1–80 chars) and the date the defect was noticed, all four required, and SHALL reject `noticedOn` set in the future. On creation the system SHALL pin both the rule-set version and the bundled playbook version active at that moment, and generate the case's initial obligations.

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

### Requirement: One case is open at a time
The system SHALL hold exactly one case as its working copy. Opening another case file SHALL replace it, subject to the warning in `export-backup`.

#### Scenario: Starting a case while one is open
- **WHEN** a tenant starts a new case while a working copy exists
- **THEN** they are warned that the open case will be replaced, and told how far its file is behind

### Requirement: Forget the working copy
The system SHALL let a tenant clear the working copy and the stored pairing in one action, behind a typed confirmation that states the action is irreversible.

The system SHALL NOT claim to delete the case file. That file is the tenant's, in their own storage, and the application cannot reach it — the confirmation SHALL say so rather than implying a deletion service exists.

#### Scenario: Forgetting the working copy
- **WHEN** a tenant confirms "forget everything" by typing the confirmation
- **THEN** the working copy and the pairing are cleared, and the tenant is told their case file is untouched and theirs to delete
