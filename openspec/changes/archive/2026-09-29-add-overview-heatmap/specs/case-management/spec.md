## ADDED Requirements

### Requirement: The in-app view stops at a day and an entry
The application SHALL show a case's record inside the application only as the overview of days, a single day, and a single entry, all read-only. It SHALL NOT show a list of cases or the case's full chronology; the case file SHALL remain the complete view of a case.

C70 removed the in-app case view entirely; C78 narrows that rather than reversing it. The file is what an adviser reads, and an in-app chronology would compete with it as the place the record is judged.

#### Scenario: Looking for the whole record
- **WHEN** a tenant wants to see every entry of the case in order
- **THEN** the application offers no in-app list of them, and exporting the case file is the way to see the whole record

#### Scenario: Looking for another case
- **WHEN** a tenant looks for a case other than the working copy
- **THEN** the application offers no list of cases, and opening a case file is the way to reach one
