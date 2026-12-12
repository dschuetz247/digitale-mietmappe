import { attachmentPresentation, downloadHref } from "@/lib/attachments/presentation";

/**
 * export-backup/spec.md (broaden-entry-attachments): the one place that
 * decides how an attachment is shown, for the case file and the entry
 * view alike.
 */
describe("attachmentPresentation", () => {
  it.each([
    ["image/jpeg", "image"],
    ["image/svg+xml", "image"],
    ["application/pdf", "pdf"],
    ["message/rfc822", "download"],
    ["text/html", "download"],
    ["application/pdf; x", "download"],
    ['x" onload="alert(1)', "download"],
    ['image/x" onerror="alert(1)', "download"],
    ["", "download"],
  ])("shows %j as %s", (mimeType, expected) => {
    expect(attachmentPresentation(mimeType)).toBe(expected);
  });
});

describe("downloadHref", () => {
  it("never carries the stored type, so nothing is rendered on following it", () => {
    expect(downloadHref("ZmFrZQ==")).toBe("data:application/octet-stream;base64,ZmFrZQ==");
  });
});
