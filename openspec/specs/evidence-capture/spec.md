# evidence-capture Specification

## Purpose

Gets photographs and documents into a case from the device the tenant already has, while saying plainly and permanently that what comes out is documentation rather than evidence.

**No in-app camera since C70.** Files are chosen from the camera roll or file storage, which also removes the camera-permission path and lets a scanned letter or a printed email be attached the same way a photograph is.

## Requirements

### Requirement: Attach images, PDFs and emails from the device
The system SHALL let a tenant attach files chosen from their device — camera roll or file storage — to an entry. The system SHALL NOT request camera access and SHALL NOT provide an in-app capture UI.

**Which files an entry takes SHALL depend on its type:**
- *Foto* SHALL take images only.
- *Notiz*, *Eingehende Nachricht* and *Ausgehende Nachricht* SHALL take images, PDFs and emails.
- *Messung*, *Lüften* and *Korrektur* SHALL NOT take files.

The picker SHALL offer only what the type takes. Any other file SHALL be refused before it is stored, with a message naming what the type takes. No other file type SHALL be accepted: every accepted type is one the system either renders safely or only offers for download.

**An email is a file of type `message/rfc822`.** Where the device reports no type or only a generic binary type, a file whose name ends in `.eml`, in any letter case, SHALL count as an email. Any other file without a reported type SHALL be refused.

Images SHALL be downscaled as `Downscale images and cap file size` requires, whichever type they are attached to. PDFs and emails SHALL be stored exactly as chosen, byte for byte, with their original name; an email SHALL be stored as `message/rfc822`.

**The way to choose files SHALL be a visible, labelled button.** Tapping it SHALL open the device's own file picker. It SHALL look like the application's other buttons and meet the target sizes in `visual-design`, rather than relying on the browser's default file field, which on the dark theme reads as plain text. Once files are chosen, the form SHALL say how many are ready to be saved.

#### Scenario: Attaching a photograph
- **WHEN** a tenant attaches a photograph of the affected wall from their camera roll
- **THEN** it is stored against the entry and appears inline in the case file

#### Scenario: Attaching a scanned letter
- **WHEN** a tenant attaches a PDF of a letter to a `communication` entry
- **THEN** it is stored the same way a photograph is, with no separate path

#### Scenario: Finding where to attach a file
- **WHEN** a tenant reaches the file field of an entry that takes attachments
- **THEN** a button labelled to choose a file is visible and, when tapped, opens the device's own file picker without requesting camera access

#### Scenario: Files chosen
- **WHEN** a tenant has chosen two files through the button
- **THEN** the form states that two files are ready to be saved

#### Scenario: A PDF on a Foto entry
- **WHEN** a tenant chooses the type *Foto* and selects a PDF
- **THEN** the file is refused with a message that *Foto* takes only images, and nothing is stored

#### Scenario: An email on a message entry
- **WHEN** a tenant chooses *Eingehende Nachricht* and attaches the landlord's email saved as `.eml`
- **THEN** it is stored unchanged as `message/rfc822` with its original name, and appears in the case file only as a link to download it

#### Scenario: An email with no reported type
- **WHEN** the device reports no type for a chosen file named `Vermieter.EML`
- **THEN** it is recognised as an email and stored as one

#### Scenario: A spreadsheet on a note
- **WHEN** a tenant chooses the type *Notiz* and selects a `.xlsx` file
- **THEN** the file is refused with a message naming images, PDF and email as what *Notiz* takes, and nothing is stored

#### Scenario: An image on a note
- **WHEN** a tenant attaches a photograph to a *Notiz*
- **THEN** it is downscaled exactly as it would be on a *Foto*

### Requirement: Downscale images and cap file size
The system SHALL downscale images to 2000 px on the long edge at JPEG quality 0.85, and SHALL reject any single file over 25MB before processing, naming the limit.

#### Scenario: An oversized file
- **WHEN** a tenant attaches a 40MB file
- **THEN** it is refused before processing and the message names the 25MB limit

### Requirement: State permanently that this is not evidence
The system SHALL display a fixed notice wherever an attachment is added and in every case file, stating that images are downscaled and their metadata is not preserved, and that the record is not tamper-evident.

#### Scenario: The notice is unavoidable
- **WHEN** a tenant adds an attachment, or an adviser opens the case file
- **THEN** the notice is present in both places and cannot be dismissed permanently

### Requirement: Warn before the case file becomes unwieldy
The system SHALL warn when the case file would exceed 50MB and SHALL name the largest entries, since PDFs reach that size quickly and the file is a single document.

#### Scenario: A case heavy with scanned letters
- **WHEN** saving would produce a file over 50MB
- **THEN** the tenant is warned before it is generated and told which entries are largest
