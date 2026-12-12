# Spec Delta

## ADDED Requirements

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
