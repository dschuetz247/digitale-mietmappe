# Tasks

Prerequisite: `home-and-attachment-ui-polish` is implemented and archived (see design, Migration Plan). Every implementation task is test-first (`.claude/rules/project-quality.md`): write the test, run it and show it fails for the right reason, then implement.

## 1. File policy per entry type

- [x] 1.1 Write tests in `src/lib/domain/__tests__/entry-types.test.ts` for `fileRuleFor` (photo → images; note, incoming, outgoing → documents; measurement, ventilation, correction → none) and `acceptAttributeFor` (photo → `image/*`; documents → `image/*,application/pdf,.eml,message/rfc822`; none → undefined). Run and confirm they fail because the functions don't exist
- [x] 1.2 Implement both in `src/lib/domain/entry-types.ts` (design D1) and verify 1.1 passes

## 2. Intake processing

- [x] 2.1 Write tests for `classifyFile`: `image/png` → image; `application/pdf` → pdf; `message/rfc822` → email; empty type + `Vermieter.EML` → email; `application/octet-stream` + `a.eml` → email; `text/plain` + `a.eml` → other; empty type + `a.xlsx` → other. Run and confirm they fail
- [x] 2.2 Write tests for `processAttachmentFile(file, rule, downscale)`:
  - rule `images` refuses a PDF with the *Foto* message before reading it
  - rule `documents`:
    - refuses an `.xlsx` with the documents message
    - stores an `.eml` byte-for-byte as `message/rfc822` with its original name
    - stores an untyped `.eml` the same way
    - refuses an untyped non-`.eml` file
    - still downscales an `image/png`
  - the size check still runs first under both rules

  **Requirement change:** the existing test "rejects an unsupported file type" asserts the retired images-and-PDF message and the old signature. Replace it with the rule-specific refusal tests and say so in the commit. Run and confirm the new tests fail
- [x] 2.3 Implement design D2, D3 and the D6 refusal strings in `src/lib/attachments/process-file.ts` and `src/lib/strings/de.ts`. Verify 2.1–2.2 and the rest of `process-file.test.ts` pass

## 3. Safe rendering

- [x] 3.1 Add tests to `src/lib/case-file/__tests__/render.test.ts`:
  - a `message/rfc822` attachment and a (hand-edited) `text/html` attachment each produce no `<embed>`, `<iframe>` or `<object>`, only an `<a download>` whose href starts `data:application/octet-stream;base64,`
  - an `image/svg+xml` attachment renders only as `<img>`
  - a `mimeType` of `x" onload="alert(1)` and a file name with `<script>` appear escaped
  - a PDF is still `<embed type="application/pdf">` plus link

  Run and confirm the email, HTML and injection tests fail
- [x] 3.2 Implement design D4 in `renderAttachment` and verify 3.1 and the whole render suite pass
- [x] 3.3 Extract the image/pdf/other split into a shared helper used by both `render.ts` and `src/app/(paired)/entries/[id]/page.tsx`, with a unit test of the helper. Verify that the entry page no longer builds a `data:` href from the stored type for non-PDF, non-image files

## 4. Entry form

- [x] 4.1 Extend `src/components/__tests__/entry-form-files.test.tsx` (from the previous change):
  - *Notiz* shows the picker button with `accept="image/*,application/pdf,.eml,message/rfc822"`
  - *Foto* has `accept="image/*"`
  - *Messung* shows no file field
  - with an image and a PDF pending under *Notiz*, switching to *Foto* leaves one pending and shows the removed-count line
  - switching to *Messung* leaves none
  - saving a *Messung* never calls `addEntryWithAttachments`

  Run and confirm they fail
- [x] 4.2 Implement design D5 and the D6 labels in `src/components/entry-form.tsx` and `de.ts`:
  - field shown when `fileRuleFor(type) !== "none"`
  - `accept` from `acceptAttributeFor`
  - rule passed to `processAttachmentFile`
  - pending files filtered on type change
  - submit gated on the rule

  Verify 4.1 passes

## 5. Verification

- [x] 5.1 Run `npm test` and `npm run lint` and report both results
- [x] 5.2 In demo mode:
  - attach an `.eml` and a PDF to a *Notiz*, check that an `.xlsx` is refused, and check that *Foto* refuses a PDF
  - export the case file and open it in Chrome and Firefox with JavaScript disabled: the email appears only as a download link and the PDF is embedded
  - hand-edit an attachment's type to `text/html`, restore the file, save it again, and confirm it shows only as a download link

  Record the results in the PR description

  Result (2026-10-07): run in demo mode. Notiz took an `.eml` and a PDF; `.xlsx` was refused with the documents message; Foto refused a PDF. The exported case file, opened with JavaScript disabled in Edge and Firefox, shows the email only as a download link and the PDF embedded; the test email's own HTML and script were never rendered. The hand-edited `text/html` restore step was not run manually, because restoring needs the paired app and a real sign-in email. By decision, it is covered by the unit tests in `render.test.ts` (hand-edited `text/html` type; type and name carrying markup) and the existing case-file parse tests.
