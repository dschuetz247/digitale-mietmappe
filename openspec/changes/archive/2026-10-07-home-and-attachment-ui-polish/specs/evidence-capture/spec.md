# Spec Delta

## MODIFIED Requirements

### Requirement: Attach images and PDFs from the device
The system SHALL let a tenant attach image or PDF files chosen from their device — camera roll or file storage — to an entry. The system SHALL NOT request camera access and SHALL NOT provide an in-app capture UI.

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
