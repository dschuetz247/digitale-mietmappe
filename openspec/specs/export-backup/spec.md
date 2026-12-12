# export-backup Specification

## Purpose

The case file: one document that an adviser can read with nothing installed and the application can read back. Since C70 it is the tenant's durable copy, held in their own storage, and there is no second format.

**Why it is not encrypted.** Encryption and reader-independence cannot both hold in one file — encrypt it and an adviser needs JavaScript and a passphrase; encrypt only the embedded data and the readable body still carries the case in plaintext. Reader-independence is what the adviser question depends on, and a forgotten passphrase would destroy a case with no recovery service behind it.

## Requirements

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

### Requirement: The file carries a machine-readable block
The file SHALL embed a machine-readable block recording `format`, `formatVersion`, `ruleSetVersion`, `playbookVersion`, `entryCount` and the case itself, so the application can restore from the same document a reader can read. A file exported from the demo SHALL also record that it is a demo.

#### Scenario: A file restores what it displays
- **WHEN** a tenant opens a file the application saved
- **THEN** the case is restored with every entry, attachment and obligation exactly as at save time

#### Scenario: A demo file says so in its block
- **WHEN** the demo case is exported
- **THEN** the machine-readable block records that the file is a demo

### Requirement: Refuse a file that cannot be trusted, and change nothing
The system SHALL refuse to open a file, leaving the working copy untouched and stating the reason, when the `format` marker is absent, when `formatVersion` is newer than the application, when the file records that it is a demo, or when the document is malformed, truncated, or its `entryCount` disagrees with the entries present. The system SHALL NOT partially load and SHALL NOT repair.

A half-loaded case looks complete and destroys evidence silently, which is worse than a visible failure. A demo file opened as a real case would put a fictional record where a real one is expected.

#### Scenario: Not a case file
- **WHEN** a tenant opens an unrelated HTML file
- **THEN** it is refused, the reason is stated, and the working copy is unchanged

#### Scenario: A truncated file
- **WHEN** a file's entry count disagrees with the entries it contains
- **THEN** it is refused rather than loaded in part

#### Scenario: A file from a newer version
- **WHEN** `formatVersion` is newer than the application
- **THEN** it is refused and says so, rather than being interpreted

#### Scenario: A demo file
- **WHEN** a tenant opens a file exported from the demo
- **THEN** it is refused with a message saying it is a demo file, and the working copy is unchanged

### Requirement: Choosing between a file and the working copy
Where opening a file would replace a working copy holding a different case, or the same case at a different entry count, the system SHALL present both with their entry counts and last-saved dates and let the tenant choose. It SHALL NOT merge them.

#### Scenario: Unsaved work about to be replaced
- **WHEN** a tenant opens a file while the working copy holds twelve entries not yet saved
- **THEN** both are shown with counts and dates and the tenant chooses which to keep

### Requirement: An attachment never runs as active content
The case file SHALL show an image attachment inline as an image and SHALL embed a PDF attachment. It SHALL present every other attachment, emails included, only as a link that downloads the file, never as embedded or navigable content. An attachment's stored type and file name SHALL be escaped wherever they appear in the file. The same SHALL hold in the application's own view of an entry.

The application itself only takes images, PDFs and emails (`evidence-capture`), but a case file can be edited by hand before it is restored, and an email can itself carry HTML. The case file is opened by advisers who didn't make it, and anything rendered from an attachment other than an image or PDF could run inside a document whose whole claim is that it needs no JavaScript and makes no network requests.

#### Scenario: An email attachment
- **WHEN** a case containing an attached `.eml` email is saved and the case file is opened
- **THEN** the email appears only as a download link carrying its name, and none of its content is rendered

#### Scenario: A hand-edited case file carrying an HTML attachment
- **WHEN** a case file edited to give an attachment the type `text/html` is restored and saved again
- **THEN** that attachment appears only as a download link, and none of its content is rendered or run

#### Scenario: A hand-edited type
- **WHEN** a case file whose embedded data gives an attachment a type containing quotes or markup is restored and saved again
- **THEN** the type and name appear escaped and the file's structure is intact

#### Scenario: A PDF is still embedded
- **WHEN** a case with a PDF attachment is saved
- **THEN** the PDF is embedded for reading, with a link to download it, as before
