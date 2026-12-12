# Design

## Context

- `processAttachmentFile` (`src/lib/attachments/process-file.ts`) checks the 25 MB limit, then accepts `application/pdf` (stored as-is) and `image/*` (downscaled to JPEG) and throws `UnsupportedFileTypeError` for anything else. It doesn't know which entry type it's processing for.
- `entry-form.tsx` shows the file field for kinds `attachment` and `communication` with `accept="image/*,application/pdf"`. It saves `pendingFiles` whenever there are any, whatever the final kind is. So today a file chosen under *Foto* is still saved if the tenant then switches to *Messung*.
- `renderAttachment` (`src/lib/case-file/render.ts:84`) puts every non-image into `<embed src="data:<mimeType>…" type="<mimeType>">`, with `mimeType` unescaped. The in-app entry page (`src/app/(paired)/entries/[id]/page.tsx:127`) links non-images with `href="data:<mimeType>…" download`.
- `parse.ts` doesn't validate `mimeType`, and `Attachment.mimeType` is a free string. No schema or format-version change is needed.
- Browsers report `.eml` inconsistently: `message/rfc822` on most desktop systems, an empty string or `application/octet-stream` on some mobile pickers.
- `home-and-attachment-ui-polish` adds the visible picker button over a hidden input. This change only alters that input's `accept` and when the field shows.

## Goals / Non-Goals

**Goals:**
- One pure policy function answers "which files does this entry type take". The form, the `accept` attribute and the processor all use it, so they can't drift apart.
- Intake only ever stores three fixed types: `image/jpeg`, `application/pdf` and `message/rfc822`.
- The rendering paths are safe for any `mimeType`, including values from a hand-edited case file, not just values this app produced.

**Non-Goals:**
- A way to remove a chosen file before saving (it doesn't exist today, and adding it is a separate change).
- Previewing or parsing emails. An `.eml` is opaque to the app.
- Any file type beyond images, PDF and email.
- A store-level invariant on which kinds may carry attachments. A restored case file may legitimately contain them, and the store has been kind-agnostic since MVP 08.
- HEIC/SVG decoding support. Images are what the browser can decode, as today (see Risks).

## Decisions

**D1: `fileRuleFor(type: EntryType)` in `src/lib/domain/entry-types.ts`** returns `"none" | "images" | "documents"`, plus `acceptAttributeFor(type)`: `undefined` for none, `"image/*"` for images, and `"image/*,application/pdf,.eml,message/rfc822"` for documents. The rule follows the type, not the kind: it's the tenant-facing types that the spec names, and *Notiz* is the only one whose kind (`note`) gains files. Alternative considered: a lookup keyed by `EntryKind`. Rejected because the spec talks in types, and the tests read better that way.

**D2: `processAttachmentFile(file, rule, downscale?)`.** The order is:
1. Size check.
2. Classify the file as image, PDF, email or other (D3).
3. Check the classification against the rule.
4. Dispatch:
   - Images are downscaled under either rule.
   - Under `documents`, PDFs are read as-is (`application/pdf`) and emails as-is, stored as `message/rfc822`.
   - Anything the rule doesn't take throws `UnsupportedFileTypeError` with the rule's message.

The `accept` attribute is only a hint (users can override it in OS pickers), so the processor stays the real gate.

**D3: Email recognition.** `classifyFile(file)` returns:
- `image` for `image/*`
- `pdf` for `application/pdf`
- `email` for `message/rfc822`, or for an empty or `application/octet-stream` type when the name matches `/\.eml$/i`
- `other` for everything else

The stored type is always the constant for the class, never `file.type`, so intake can't write a free-form type. Alternative considered: also trusting the `.eml` extension when a specific type is reported (for example `text/plain`). Rejected because the extension only fills in for a missing type and never overrides one the device reported.

**D4: Rendering on a strict allowlist, with the data URI type separate from the stored type.**
- `image/*` → `<img>`, as today. Scripts don't run inside an image context, including SVG.
- Exactly `application/pdf` → `<embed type="application/pdf">` plus the download link, as today. The type is written as the constant, not taken from the data.
- Anything else, emails included → only `<a href="data:application/octet-stream;base64,…" download="<escaped name>">`. Using octet-stream for the href means that even a browser ignoring `download` gets nothing it would render.
- Names go through the existing `escapeHtml`. The same three-way split is applied in the in-app entry page, so the two views can't disagree.

Alternative considered: escaping the stored type and keeping `<embed>` for everything. Rejected because escaping stops attribute injection, but `<embed>` of `text/html` or `image/svg+xml` from a hand-edited file would still render active content.

**D5: Changing type drops pending files the new type won't take, and says so.** When the type changes, any `pendingFiles` that `fileRuleFor(newType)` rejects are removed, and a status line names how many (`2 Dateien entfernt – Foto nimmt nur Bilder` / `… – Messung nimmt keine Dateien`). The submit path gates on the rule, not on `pendingFiles.length`, which fixes the "file saved on a *Messung*" quirk above. Alternatives considered: keeping the files and refusing at save (the tenant may have no visible field to fix it from), and dropping them silently (the tenant loses work without knowing). Both rejected.

**D6: Strings.** `attachmentRefusals.unsupportedType` is replaced by:
- `attachmentRefusals.photoImagesOnly`: "*Foto* nimmt nur Bilder."
- `attachmentRefusals.documentsOnly`: "Möglich sind Bilder, PDF und E-Mails (.eml)."

Both are prefixed by the file's name. The *Foto* label becomes `Foto`, and `filesLabelMessage` / a new `filesLabelNote` become `Foto, PDF oder E-Mail (optional)`.

## Risks / Trade-offs

- [An `.eml` can carry HTML and its own attachments] → The app never renders or parses it, only offers it for download (D4). What happens next is up to the tenant's or adviser's mail program, as with any email they receive.
- [A mobile picker reports `.eml` with a type other than empty or octet-stream] → The file is refused with the documents message, so nothing unsafe gets in. If this turns out to be common, D3 can widen the fallback without changing the spec's allowlist.
- [`image/*` includes types the browser can't decode (HEIC on Chrome, some SVG)] → Same as today: downscaling fails and the existing `fileProcessingFailed` message shows.
- [Existing *Foto* entries with PDFs] → Untouched. They render through the PDF path. Only new choices are restricted.

## Migration Plan

No data migration. Ship after `home-and-attachment-ui-polish` is archived, because both modify the evidence-capture attach requirement and this delta's text includes that change's additions. Rollback is a revert. Any `.eml` attachments saved in the meantime would then be `<embed>`ded by the old renderer, so a rollback should keep D4.
