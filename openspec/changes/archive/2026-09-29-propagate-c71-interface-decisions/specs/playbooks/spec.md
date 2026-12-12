## MODIFIED Requirements

### Requirement: Show what to record, with its guidance, where the work happens
The system SHALL show due steps on the home screen, each with its label and hint, and SHALL carry that guidance into the entry form when a tenant acts on a step — so the explanation of what to record is present at the moment of recording rather than only in a list.

**A recurring step SHALL occupy one row, not one row per occurrence.** The row SHALL carry the step's label and hint, the current occurrence — the one the tenant can act on — and a tally of the series to date. Rows SHALL be ordered by when their current occurrence falls due, alongside the obligations that do not recur.

**The hint SHALL be shown, not collapsed behind a control.** It is the sentence that tells a tenant to take the reading now rather than write it up later from memory, which is the behaviour the whole recording series depends on; a hint that must be opened to be read is a hint most tenants never read.

#### Scenario: Acting on a due step
- **WHEN** a tenant taps a due step on the home screen
- **THEN** the entry form opens with the step's kind pre-filled and its label and hint shown, and the entry is linked to that step

#### Scenario: A step that has run for months
- **WHEN** a twice-daily step has fallen due more than a hundred times
- **THEN** the home screen shows it as one row carrying the next thing to do and how the series stands, not as a list of occurrences

#### Scenario: The hint at first sight
- **WHEN** a tenant opens the home screen
- **THEN** each due step's hint is legible without opening anything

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
