## MODIFIED Requirements

### Requirement: Save the case as one self-contained readable file
The system SHALL save the case as a single unencrypted HTML file with attachments inline as base64, containing: the case header; the non-evidential and no-assurances notices; chronological entries with both timestamps and any "recorded N days after" marker; and obligations split into elapsed and outstanding, each with its rule-set version, basis and note. The file SHALL render correctly offline in current Firefox, Chrome and Safari, with no network requests and no JavaScript required to read it, and SHALL be named `digitale-miet-akte-<name-slug>-<YYYY-MM-DD>.html` after the name the application shows (demo-only-presentation). A file exported from the demo SHALL be named `demo-digitale-miet-akte-<name-slug>-<YYYY-MM-DD>.html`.

#### Scenario: Saving a populated case
- **WHEN** a tenant saves a case with entries, attachments and obligations
- **THEN** one HTML file is produced containing all of them inline

#### Scenario: Reader independence
- **WHEN** an adviser opens the file in Firefox, Chrome or Safari with JavaScript disabled and no network
- **THEN** the whole case is readable in chronological order

#### Scenario: Timestamps and lateness visible to the reader
- **WHEN** an adviser reads any entry
- **THEN** both `occurredAt` and `recordedAt` are shown, with the "recorded N days after" marker where they differ by more than 48 hours

#### Scenario: Elapsed deadlines shown separately
- **WHEN** a case has one elapsed and two open obligations
- **THEN** a section headed "Deadlines already passed" lists the elapsed one separately from the outstanding ones

#### Scenario: Notices present in every file
- **WHEN** any case is saved
- **THEN** the file carries the metadata notice, the not-verifiable statement, and the statement that the pilot gives no assurances

#### Scenario: A file from the demo
- **WHEN** a visitor exports the demo case
- **THEN** the file is named `demo-digitale-miet-akte-<name-slug>-<YYYY-MM-DD>.html`

