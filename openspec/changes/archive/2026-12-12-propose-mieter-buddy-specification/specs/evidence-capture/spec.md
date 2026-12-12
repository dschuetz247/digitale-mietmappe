## Purpose

Gets photographs and documents into a case from the device the tenant already has, while saying plainly and permanently that what comes out is documentation rather than evidence.

**No in-app camera since C70.** Files are chosen from the camera roll or file storage, which also removes the camera-permission path and lets a scanned letter or a printed email be attached the same way a photograph is.

## ADDED Requirements

### Requirement: Attach images and PDFs from the device
The system SHALL let a tenant attach image or PDF files chosen from their device — camera roll or file storage — to an entry. The system SHALL NOT request camera access and SHALL NOT provide an in-app capture UI.

#### Scenario: Attaching a photograph
- **WHEN** a tenant attaches a photograph of the affected wall from their camera roll
- **THEN** it is stored against the entry and appears inline in the case file

#### Scenario: Attaching a scanned letter
- **WHEN** a tenant attaches a PDF of a letter to a `communication` entry
- **THEN** it is stored the same way a photograph is, with no separate path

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
