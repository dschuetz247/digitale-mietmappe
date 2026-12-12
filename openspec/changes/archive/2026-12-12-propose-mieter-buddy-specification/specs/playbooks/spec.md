## Purpose

Shows a tenant what to record for their kind of defect, in order, without ever telling them what they are entitled to.

**One playbook ships, bundled.** In-product authoring and publication are deferred (C56), so there is no playbook endpoint and no fetch. **Since C70 there are also no local notifications**, so a due step waits on the home screen rather than reaching out at its authored time — see `platform-storage`.

## ADDED Requirements

### Requirement: Load the bundled playbook and pin its version
The system SHALL load the bundled playbook matching the case's defect type on case creation, pin that playbook's version to the case as `playbookVersion`, and create a `playbook_step` obligation per step, due `promptAfterDays` after creation. Playbooks SHALL be versioned JSON shipped with the application, for the same reasons as the rule set: inspectable, diffable, and citable by version.

A case's pinned `playbookVersion` SHALL NOT change when the application is updated.

#### Scenario: A new case picks up the bundled playbook
- **WHEN** a tenant starts a case of type `damp_mould`
- **THEN** the bundled damp playbook's steps become due items in order and the case pins that playbook's version

#### Scenario: A later release does not alter an existing case
- **WHEN** the application ships revised steps after a case was created
- **THEN** that case keeps the version pinned at its creation and its steps are unchanged

### Requirement: Show what to record, with its guidance, where the work happens
The system SHALL show due steps on the home screen in order, each with its label and hint, and SHALL carry that guidance into the entry form when a tenant acts on a step — so the explanation of what to record is present at the moment of recording rather than only in a list.

#### Scenario: Acting on a due step
- **WHEN** a tenant taps a due step on the home screen
- **THEN** the entry form opens with the step's kind pre-filled and its label and hint shown, and the entry is linked to that step

### Requirement: A step may recur on an authored schedule
A playbook step MAY carry a recurrence schedule expressing an interval in whole days and one or more local times of day, so a step may fall due more than once a day. Occurrences SHALL be computed from the schedule and the case, never from when a previous occurrence was satisfied, and only the current occurrence and the next SHALL be materialised. `promptAfterDays` SHALL offset the first occurrence, after which the series runs on its schedule.

**An authored time no longer means a notification fires.** With no local notifications the occurrence becomes due at that moment and waits for the tenant to open the app. The time still matters, because readings taken at comparable times are what can be compared.

#### Scenario: Twice-daily readings
- **WHEN** a step is scheduled at a one-day interval at 08:00 and 20:00
- **THEN** two occurrences fall due each day at those local times, with only the current and next materialised

#### Scenario: A weekly step
- **WHEN** a step is scheduled every seven days at 18:00
- **THEN** exactly one occurrence falls due each week, so an interval other than one day is honoured

#### Scenario: A first-prompt offset on a recurring step
- **WHEN** a step carries `promptAfterDays` of 3 and a seven-day schedule
- **THEN** its first occurrence falls due on day 3 and the next on day 10, computed from the case

### Requirement: Occurrences never drift, and a missed one stays visible
A missed occurrence SHALL NOT postpone any later one. Each occurrence SHALL remain satisfiable from its scheduled time until the next occurrence of that step falls due, at which moment it SHALL become `elapsed` and SHALL NOT be satisfiable. An elapsed occurrence SHALL stay visible in the record, because the gap is part of it.

#### Scenario: A missed morning reading
- **WHEN** the 08:00 occurrence is unsatisfied and 20:00 arrives
- **THEN** the 20:00 occurrence falls due regardless and the 08:00 one becomes `elapsed` and remains visible

#### Scenario: Filling one in late
- **WHEN** the 08:00 occurrence is still open at 11:00 and the tenant records a reading stating it was taken at 08:15
- **THEN** it is satisfied, `occurredAt` is 08:15, `recordedAt` is 11:00, and the entry displays as recorded late

### Requirement: A step can only be completed with linked evidence
The system SHALL require a step to be linked to an entry before it can be marked done, and SHALL let a tenant dismiss a step as not applicable, recording the dismissal. Dismissing a recurring step SHALL stop the whole series for that case.

#### Scenario: Ticking a step with nothing behind it
- **WHEN** a tenant marks a step done without an entry
- **THEN** the action is refused

#### Scenario: Dismissing a recurring step
- **WHEN** a tenant dismisses a recurring step as not applicable
- **THEN** the dismissal is recorded and no further occurrence is generated for that case
