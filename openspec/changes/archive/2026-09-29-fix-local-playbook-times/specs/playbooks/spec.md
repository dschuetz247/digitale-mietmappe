## MODIFIED Requirements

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
