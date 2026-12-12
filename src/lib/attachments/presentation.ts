/**
 * How an attachment is shown, in the case file and in the entry view
 * alike (export-backup/spec.md, "An attachment never runs as active
 * content"). An allowlist on the stored type: an image is shown as an
 * image, a PDF is embedded, and everything else -- emails, and whatever
 * a hand-edited case file claims -- is only offered for download.
 *
 * The stored type is read, never trusted: a malformed one, even one
 * starting `image/`, falls through to a download rather than being
 * written into markup.
 */

export type AttachmentPresentation = "image" | "pdf" | "download";

const IMAGE_MIME_TYPE = /^image\/[a-z0-9][a-z0-9.+-]*$/i;

export function attachmentPresentation(mimeType: string): AttachmentPresentation {
  if (IMAGE_MIME_TYPE.test(mimeType)) return "image";
  if (mimeType === "application/pdf") return "pdf";
  return "download";
}

/**
 * A link that downloads rather than displays: the data URI names a
 * neutral type, so even a browser ignoring `download` gets nothing it
 * would render.
 */
export function downloadHref(base64: string): string {
  return `data:application/octet-stream;base64,${base64}`;
}
