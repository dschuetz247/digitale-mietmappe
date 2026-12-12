import {
  FileTooLargeError,
  MAX_FILE_BYTES,
  UnsupportedFileTypeError,
  assertWithinSizeLimit,
  classifyFile,
  processAttachmentFile,
} from "@/lib/attachments/process-file";

function fileOfSize(bytes: number, type: string, name = "test"): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe("assertWithinSizeLimit (task 7.1)", () => {
  it("accepts a file at exactly the limit", () => {
    expect(() => assertWithinSizeLimit(fileOfSize(MAX_FILE_BYTES, "application/pdf"))).not.toThrow();
  });

  it("rejects a file over 25MB, naming the limit", () => {
    expect(() => assertWithinSizeLimit(fileOfSize(MAX_FILE_BYTES + 1, "application/pdf"))).toThrow(
      FileTooLargeError,
    );
    expect(() => assertWithinSizeLimit(fileOfSize(MAX_FILE_BYTES + 1, "application/pdf"))).toThrow(
      /maximal 25 ?MB/,
    );
  });
});

describe("processAttachmentFile", () => {
  it("stores a PDF as base64 without downscaling", async () => {
    const file = fileOfSize(1024, "application/pdf", "letter.pdf");
    const result = await processAttachmentFile(file, "documents");

    expect(result.mimeType).toBe("application/pdf");
    expect(result.originalFileName).toBe("letter.pdf");
    expect(result.data.length).toBeGreaterThan(0);
  });

  it("rejects an oversized PDF before attempting to read it", async () => {
    const file = fileOfSize(MAX_FILE_BYTES + 1, "application/pdf");
    await expect(processAttachmentFile(file, "documents")).rejects.toThrow(FileTooLargeError);
  });

  it("routes an image through the (stubbed) downscale step", async () => {
    const file = fileOfSize(1024, "image/jpeg", "photo.jpg");
    const stubDownscale = jest.fn().mockResolvedValue("ZmFrZS1kYXRh"); // "fake-data"

    const result = await processAttachmentFile(file, "images", stubDownscale);

    expect(stubDownscale).toHaveBeenCalledWith(file);
    expect(result.mimeType).toBe("image/jpeg");
    expect(result.data).toBe("ZmFrZS1kYXRh");
  });

  it("rejects an oversized image before ever calling the downscale step", async () => {
    const file = fileOfSize(MAX_FILE_BYTES + 1, "image/jpeg");
    const stubDownscale = jest.fn();

    await expect(processAttachmentFile(file, "images", stubDownscale)).rejects.toThrow(FileTooLargeError);
    expect(stubDownscale).not.toHaveBeenCalled();
  });
});

/** evidence-capture/spec.md (broaden-entry-attachments): images, PDF and email -- nothing else. */
describe("classifyFile", () => {
  it.each([
    ["image/png", "wand.png", "image"],
    ["application/pdf", "brief.pdf", "pdf"],
    ["message/rfc822", "mail.eml", "email"],
    ["", "Vermieter.EML", "email"],
    ["application/octet-stream", "a.eml", "email"],
    ["text/plain", "a.eml", "other"],
    ["", "a.xlsx", "other"],
  ])("reads type %j named %s as %s", (type, name, expected) => {
    expect(classifyFile(fileOfSize(4, type, name))).toBe(expected);
  });
});

describe("processAttachmentFile by the entry type's rule", () => {
  const EML = "From: vermieter@example.org\r\nSubject: Reparatur\r\n\r\nHallo";

  async function bytesOf(base64: string): Promise<string> {
    return Buffer.from(base64, "base64").toString("utf8");
  }

  afterEach(() => jest.restoreAllMocks());

  it("refuses a PDF on Foto before reading it, saying Foto takes only images", async () => {
    const read = jest.spyOn(FileReader.prototype, "readAsDataURL");
    const file = fileOfSize(1024, "application/pdf", "brief.pdf");

    await expect(processAttachmentFile(file, "images")).rejects.toThrow(UnsupportedFileTypeError);
    await expect(processAttachmentFile(file, "images")).rejects.toThrow(/brief\.pdf.*nur Bilder/);
    expect(read).not.toHaveBeenCalled();
  });

  it("refuses a spreadsheet, naming images, PDF and email", async () => {
    const file = fileOfSize(1024, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "zaehler.xlsx");
    await expect(processAttachmentFile(file, "documents")).rejects.toThrow(/zaehler\.xlsx.*Bilder, PDF und E-Mails/);
  });

  it("stores an email byte for byte as message/rfc822 under its own name", async () => {
    const file = new File([EML], "Reparatur.eml", { type: "message/rfc822" });
    const result = await processAttachmentFile(file, "documents");

    expect(result.mimeType).toBe("message/rfc822");
    expect(result.originalFileName).toBe("Reparatur.eml");
    expect(await bytesOf(result.data)).toBe(EML);
  });

  it("stores an untyped .eml the same way", async () => {
    const file = new File([EML], "Vermieter.EML", { type: "" });
    const result = await processAttachmentFile(file, "documents");

    expect(result.mimeType).toBe("message/rfc822");
    expect(await bytesOf(result.data)).toBe(EML);
  });

  it("refuses an untyped file that is not an email", async () => {
    await expect(processAttachmentFile(fileOfSize(8, "", "notiz.docx"), "documents")).rejects.toThrow(
      UnsupportedFileTypeError,
    );
  });

  it("still downscales an image attached to a note", async () => {
    const stubDownscale = jest.fn().mockResolvedValue("ZmFrZS1kYXRh");
    const file = fileOfSize(1024, "image/png", "wand.png");

    const result = await processAttachmentFile(file, "documents", stubDownscale);

    expect(stubDownscale).toHaveBeenCalledWith(file);
    expect(result.mimeType).toBe("image/jpeg");
  });

  it.each(["images", "documents"] as const)("checks the size first under %s", async (rule) => {
    const file = fileOfSize(MAX_FILE_BYTES + 1, "application/zip", "gross.zip");
    await expect(processAttachmentFile(file, rule)).rejects.toThrow(FileTooLargeError);
  });
});
