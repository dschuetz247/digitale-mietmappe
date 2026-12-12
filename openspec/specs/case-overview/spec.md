# case-overview Specification

## Purpose

Shows the shape of a case's record at a glance — which days were recorded, partly recorded or missed, and where the entries are — and lets a tenant open a day and an entry to read them, without ever changing the record or growing the home screen.

## Requirements

### Requirement: An overview of days opens the home screen
The home screen SHALL begin with an overview of the case's days: one square per calendar day in the device's local time, seven to a row from Monday to Sunday, five weeks visible at once, the current week last. Older weeks SHALL be reachable by swiping and by a control that does not need a gesture. The overview SHALL occupy the same space however long the case has run.

It covers the days from the earliest of the case's noticed date, its creation and its earliest entry, up to today.

#### Scenario: A case in its first week
- **WHEN** a tenant opens the home screen of a case created three days ago
- **THEN** the overview shows five weeks, with the case's days marked and the days before it shown as outside the case

#### Scenario: A case running ninety days
- **WHEN** a tenant opens the home screen of a case running ninety days
- **THEN** the overview shows the latest five weeks in the same space as for a three-day case, and older weeks are reached by swiping or by the control

### Requirement: Each day states what was due and what was recorded
Each square SHALL state one of: every occurrence due that day recorded; some recorded; none recorded; nothing due. It SHALL also state whether any entry was made that day. Each state SHALL be shown by a symbol as well as a colour, and each square SHALL have an accessible name giving the date and the counts.

An occurrence counts as due on the day it falls due. A recurring occurrence is recorded when an entry carrying its step was made for it; a one-off obligation is recorded when it is done. A dismissed obligation is not counted. An occurrence whose time has not yet come today is not yet due and is not counted as missed.

#### Scenario: One of two readings recorded
- **WHEN** a twice-daily step's 08:00 reading was recorded on a day and its 20:00 reading was not
- **THEN** that day's square shows the partly-recorded state by symbol and colour, and its accessible name gives the date and *1 von 2 erfasst*

#### Scenario: A day with entries and nothing due
- **WHEN** a tenant recorded a note on a day on which nothing fell due
- **THEN** the square shows nothing due, and shows that an entry was made

#### Scenario: Today before the evening reading
- **WHEN** it is 14:00 and the day's 08:00 reading was recorded
- **THEN** today's square counts the 08:00 reading as recorded and does not count the 20:00 reading as missed

### Requirement: The overview agrees with the step tally and materialises nothing
A day's counts SHALL come from the same derivation as each recurring step's tally, so that for every step the recorded and missed occurrences summed over all days equal that step's tally. Drawing the overview SHALL NOT create, change or persist any obligation.

#### Scenario: Summing the days
- **WHEN** the recorded and missed occurrences of a step are summed over every day of the case
- **THEN** they equal the recorded count and the gap count of that step's tally

#### Scenario: Drawing the overview
- **WHEN** the overview is drawn for a case of any length
- **THEN** no obligation exists afterwards beyond the current and next occurrence of each step and the case's one-off obligations

### Requirement: The squares can be tapped with a finger
At a 360 px viewport each square SHALL be at least 40 × 40 CSS px, with at least 4 CSS px between squares.

#### Scenario: The minimum viewport
- **WHEN** the home screen is shown at a 360 px viewport
- **THEN** every square is at least 40 × 40 CSS px and squares are at least 4 CSS px apart

### Requirement: A day opens as a read-only sheet
Tapping a day SHALL open a sheet listing that day's due occurrences, each marked recorded or not recorded, and that day's entries by the time they occurred, each with its time, entry type, opening words and, for a photograph, a thumbnail. The sheet SHALL NOT offer to record, satisfy, dismiss or edit anything.

#### Scenario: Opening a day
- **WHEN** a tenant taps a day with one recorded reading, one missed reading and a note
- **THEN** the sheet lists both readings, marked recorded and not recorded, and the entries of that day with time, type and opening words

#### Scenario: A missed day
- **WHEN** a tenant taps a day on which nothing due was recorded
- **THEN** the sheet shows each missed occurrence as not recorded and offers no way to record it

### Requirement: An entry opens read-only
Tapping an entry in the day sheet SHALL show it in full: both timestamps and any late marker, its text, its structured values, its attachments with the notice that attachments are not evidence, and links to any entry it corrects or that corrects it. Nothing in the entry view SHALL change the entry or the case.

#### Scenario: Reading a corrected measurement
- **WHEN** a tenant opens a measurement that a later correction refers to
- **THEN** it shows both timestamps, the values, and a link to the correction, and the correction links back to it

#### Scenario: A photograph
- **WHEN** a tenant opens an entry carrying a photograph
- **THEN** the photograph is shown with the notice that it is not evidence and that its metadata was not preserved
