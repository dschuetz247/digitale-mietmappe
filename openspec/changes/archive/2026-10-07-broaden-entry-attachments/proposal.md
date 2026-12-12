# Proposal

## Why

The correspondence that matters most in a tenancy dispute is often email, and a tenant who saves the landlord's email as `.eml` can't attach it today ("Möglich sind Bilder und PDF"). A *Notiz* can't carry a file at all, so a photo or PDF that belongs with a note has nowhere to go. On the other side, *Foto* currently also accepts PDFs, which isn't what the type's name promises.

The set of accepted files is widened deliberately narrowly. Every type the app accepts is one it either renders safely (images, PDF) or only ever offers for download (email). Accepting arbitrary files would put content into the case file that the app can't vouch for.

## What Changes

- *Notiz* entries can carry files, with the same limits as today: 25 MB per file, the 50 MB case-file warning, and the non-evidential notice wherever files are added.
- Which files an entry type takes depends on the type:
  - *Foto*: images only. **BREAKING:** PDFs are no longer accepted on *Foto*. Existing *Foto* entries with PDFs are untouched.
  - *Notiz*, *Eingehende Nachricht*, *Ausgehende Nachricht*: images, PDF and email (`.eml`).
  - *Messung*, *Lüften*, *Korrektur*: still take no files.
  - Any other file is refused with a message naming what the type allows.
- Images are still downscaled and re-encoded, whichever type they're attached to. PDFs and emails are stored byte-for-byte as chosen.
- An email is shown in the case file and the in-app entry view **only as a download link**. It's never rendered.
- As protection against hand-edited case files, the case file and the entry view render on an allowlist: images inline, PDFs embedded, everything else a download link. A stored type or file name never becomes active content.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `evidence-capture`: "Attach images and PDFs from the device" is renamed to "Attach images, PDFs and emails from the device". It now states which entry types take files, which files each takes, and how an email is recognised.
- `journal`: "Add an entry of any kind". The *Foto* scenario is narrowed to images, and a *Notiz* scenario with a file is added.
- `export-backup`: a new requirement that attachments in the case file never render as active content.

## Impact

- `src/lib/attachments/process-file.ts`: per-type acceptance; email recognition; PDF and email stored as-is.
- `src/components/entry-form.tsx`: the file field shows for *Notiz*; `accept` depends on the type.
- `src/lib/case-file/render.ts` and `src/app/(paired)/entries/[id]/page.tsx`: only `application/pdf` is embedded; all other non-images become a download link with a neutral data type.
- `src/lib/strings/de.ts`: refusal and label strings.
- No IndexedDB schema change and no case-file format version change: `Attachment.mimeType` already accepts any string, and `parse.ts` doesn't restrict it.
- **Depends on `home-and-attachment-ui-polish`**, which modifies the same evidence-capture requirement and adds the visible picker button. Archive that change first.
