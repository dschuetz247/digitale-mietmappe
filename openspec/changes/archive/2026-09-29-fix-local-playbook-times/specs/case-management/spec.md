## MODIFIED Requirements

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
