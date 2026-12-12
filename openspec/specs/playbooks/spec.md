# playbooks Specification

## Purpose

Shows a tenant what to record for their kind of defect, in order, without ever telling them what they are entitled to.

**One playbook ships, bundled.** In-product authoring and publication are deferred (C56), so there is no playbook endpoint and no fetch. **Since C70 there are also no local notifications**, so a due step waits on the home screen rather than reaching out at its authored time — see `platform-storage`.

## Requirements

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
The system SHALL show due steps on the home screen, each with its label and hint, and SHALL carry that guidance into the entry form when a tenant acts on a step — so the explanation of what to record is present at the moment of recording rather than only in a list.

**A recurring step SHALL occupy one row, not one row per occurrence.** The row SHALL carry the step's label and hint, the current occurrence — the one the tenant can act on — and a tally of the series to date. Rows SHALL be ordered by when their current occurrence falls due, alongside the obligations that do not recur.

**Each due row SHALL be a card that opens and closes, and SHALL start closed.** A closed card SHALL show the label, the state, when the current occurrence falls due and, for a recurring step, its tally, so the list still answers "what is due" at a glance. The open card SHALL show the hint. Whether a card is open SHALL NOT be stored: every time the home screen is shown, every card starts closed again.

**Acting on a step SHALL require opening its card.** The controls that record or dismiss a step SHALL be shown only in the open card, with the hint above them. The hint is the sentence that tells a tenant to take the reading now rather than write it up later from memory, and the whole recording series depends on that behaviour. It need not be read every time the list is glanced at, but it SHALL be in front of the tenant every time they decide to act.

#### Scenario: Acting on a due step
- **WHEN** a tenant opens a due step's card on the home screen and taps the control to record it
- **THEN** the entry form opens with the step's kind pre-filled and its label and hint shown, and the entry is linked to that step

#### Scenario: A step that has run for months
- **WHEN** a twice-daily step has fallen due more than a hundred times
- **THEN** the home screen shows it as one row carrying the next thing to do and how the series stands, not as a list of occurrences

#### Scenario: The hint at first sight
- **WHEN** a tenant opens the home screen
- **THEN** every due card is closed and shows its label, state, due time and, for a recurring step, its tally; the hint is not shown until the card is opened

#### Scenario: No way to act past the hint
- **WHEN** a tenant wants to record or dismiss a due step
- **THEN** the only controls that do so are in the step's open card, below its hint

#### Scenario: Open cards do not stay open
- **WHEN** a tenant opens a card, leaves the home screen, and returns to it or reloads the page
- **THEN** that card is closed again

### Requirement: A step may recur on an authored schedule
A playbook step MAY carry a recurrence schedule expressing an interval in whole days and one or more local times of day, so a step may fall due more than once a day. Occurrences SHALL be computed from the schedule and the case, never from when a previous occurrence was satisfied, and only the current occurrence and the next SHALL be materialised. `promptAfterDays` SHALL offset the first occurrence, after which the series runs on its schedule.

**Local means the case's pinned time zone** (`case-management`). Authored times SHALL be wall-clock times in that zone and days SHALL be counted in it, so a time holds across daylight-saving changes, and a device that later changes zone SHALL NOT move a running case's schedule. A case without a pinned zone SHALL be read as `Europe/Berlin`.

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

#### Scenario: Across a daylight-saving change
- **WHEN** a case pinned to `Europe/Berlin` has an 08:00 step and the clocks go forward or back overnight
- **THEN** the occurrence on the morning after still falls due at 08:00 Berlin time

#### Scenario: A device that changes zone
- **WHEN** a case pinned to `Europe/Berlin` is opened on a device set to another zone
- **THEN** its occurrences still fall due at the authored times in Berlin

### Requirement: Occurrences never drift, and a missed one stays visible
A missed occurrence SHALL NOT postpone any later one. Each occurrence SHALL remain satisfiable from its scheduled time until the next occurrence of that step falls due, at which moment it SHALL become `elapsed` and SHALL NOT be satisfiable.

An elapsed occurrence SHALL stay visible **in the record** — in the step's own history and in the case file — because the gap is part of it. It leaves the home screen at the moment the next occurrence falls due and is counted in that step's gap tally, as `obligations-engine` sets out. It SHALL NOT be re-labelled as done or satisfied at any point: the series is read for its gaps as much as for its values.

#### Scenario: A missed morning reading
- **WHEN** the 08:00 occurrence is unsatisfied and 20:00 arrives
- **THEN** the 20:00 occurrence falls due regardless, the 08:00 one becomes `elapsed`, leaves the home screen, and is counted as a gap that remains visible in the step's history and in the case file

#### Scenario: Filling one in late
- **WHEN** the 08:00 occurrence is still open at 11:00 and the tenant records a reading stating it was taken at 08:15
- **THEN** it is satisfied, `occurredAt` is 08:15, `recordedAt` is 11:00, and the entry displays as recorded late

#### Scenario: A gap is not an achievement
- **WHEN** a step's tally is shown on the home screen or in the case file
- **THEN** recorded occurrences and gaps are counted separately, and no gap is presented as a satisfied occurrence

#### Scenario: A surplus reading does not fill a gap
- **WHEN** a once-daily step has three readings recorded on Monday and none on Tuesday
- **THEN** Monday counts as one recorded occurrence and Tuesday as a gap, and the tally shows one gap

### Requirement: A step can only be completed with linked evidence
The system SHALL require a step to be linked to an entry before it can be marked done, and SHALL let a tenant dismiss a step as not applicable, recording the dismissal. Dismissing a recurring step SHALL stop the whole series for that case.

#### Scenario: Ticking a step with nothing behind it
- **WHEN** a tenant marks a step done without an entry
- **THEN** the action is refused

#### Scenario: Dismissing a recurring step
- **WHEN** a tenant dismisses a recurring step as not applicable
- **THEN** the dismissal is recorded and no further occurrence is generated for that case
