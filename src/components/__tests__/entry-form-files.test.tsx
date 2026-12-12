import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { EntryForm } from "@/components/entry-form";
import { addEntry, addEntryWithAttachments } from "@/lib/domain/store";
import { processAttachmentFile } from "@/lib/attachments/process-file";

/**
 * evidence-capture/spec.md: files are chosen through a visible, labelled
 * button that opens the device's own picker -- not the browser's bare
 * file field (home-and-attachment-ui-polish) -- and which files a type
 * takes depends on the type: Foto images, Notiz and the Nachricht types
 * images, PDF and email, the rest none (broaden-entry-attachments).
 */

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("../../lib/domain/store", () => ({
  ...jest.requireActual("../../lib/domain/store"),
  listEntriesForCase: jest.fn(async () => []),
  addEntry: jest.fn(async () => ({ id: "e1" })),
  addEntryWithAttachments: jest.fn(async () => ({ entry: { id: "e1" }, attachments: [] })),
}));
jest.mock("../../lib/case-file/file-link", () => ({ writeBackIfPossible: jest.fn(async () => {}) }));
jest.mock("../../lib/attachments/case-file-size", () => ({
  ...jest.requireActual("../../lib/attachments/case-file-size"),
  estimateCaseFileSize: jest.fn(async () => ({ totalBytes: 0, exceedsWarningThreshold: false, largestEntries: [] })),
}));
jest.mock("../../lib/attachments/process-file", () => ({
  processAttachmentFile: jest.fn(async (file: File) => ({
    mimeType: file.type.startsWith("image/") ? "image/jpeg" : file.type,
    byteSize: 3,
    data: "AAAA",
    originalFileName: file.name,
  })),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const DOCUMENTS_ACCEPT = "image/*,application/pdf,.eml,message/rfc822";

describe("EntryForm file picker", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    jest.clearAllMocks();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(<EntryForm caseId="c1" />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function chooseType(name: string) {
    const label = [...container.querySelectorAll("label")].find((l) => l.textContent === name);
    act(() => label!.querySelector("input")!.click());
  }

  const fileInput = () => container.querySelector<HTMLInputElement>('input[type="file"]');
  const chooseButton = () =>
    [...container.querySelectorAll("button")].find((b) => b.textContent === "Dateien auswählen");
  const text = () => container.textContent ?? "";

  async function pick(...files: File[]) {
    const input = fileInput()!;
    Object.defineProperty(input, "files", { value: files, configurable: true });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  function setValue(id: string, value: string) {
    const input = container.querySelector<HTMLInputElement>(`#${id}`)!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  const photo = () => new File(["a"], "wand.jpg", { type: "image/jpeg" });
  const pdf = () => new File(["b"], "brief.pdf", { type: "application/pdf" });

  describe("on Foto", () => {
    beforeEach(() => chooseType("Foto"));

    it("shows a visible button to choose files, described by the field's label", () => {
      const button = chooseButton();
      expect(button).toBeDefined();
      expect(button!.type).toBe("button");
      const describedBy = document.getElementById(button!.getAttribute("aria-describedby") ?? "");
      // Requirement change (broaden-entry-attachments): Foto no longer
      // takes PDFs, so its label no longer offers them.
      expect(describedBy?.textContent).toBe("Foto");
    });

    it("opens the device's own picker through the hidden file input", () => {
      const input = fileInput()!;
      expect(input.classList.contains("hidden")).toBe(true);
      const click = jest.spyOn(input, "click").mockImplementation(() => {});

      act(() => chooseButton()!.click());

      expect(click).toHaveBeenCalledTimes(1);
    });

    it("offers images only, and never asks for the camera", () => {
      const input = fileInput()!;
      // Requirement change (broaden-entry-attachments): was image/*,application/pdf.
      expect(input.getAttribute("accept")).toBe("image/*");
      expect(input.multiple).toBe(true);
      expect(input.hasAttribute("capture")).toBe(false);
    });

    it("says how many files are ready once two are chosen, processed as images only", async () => {
      await pick(photo(), photo());

      expect(text()).toContain("2 Dateien bereit zum Speichern");
      expect(processAttachmentFile).toHaveBeenCalledWith(expect.any(File), "images");
    });
  });

  describe("on Notiz", () => {
    beforeEach(() => chooseType("Notiz"));

    it("shows the button and offers images, PDF and email", () => {
      expect(chooseButton()).toBeDefined();
      expect(fileInput()!.getAttribute("accept")).toBe(DOCUMENTS_ACCEPT);
      const describedBy = document.getElementById(chooseButton()!.getAttribute("aria-describedby") ?? "");
      expect(describedBy?.textContent).toBe("Foto, PDF oder E-Mail (optional)");
    });

    it("processes what is chosen under the documents rule", async () => {
      await pick(pdf());
      expect(processAttachmentFile).toHaveBeenCalledWith(expect.any(File), "documents");
    });

    it("keeps only the images when switched to Foto, and says one was removed", async () => {
      await pick(photo(), pdf());
      chooseType("Foto");

      expect(text()).toContain("1 Datei bereit zum Speichern");
      expect(text()).toContain("1 Datei entfernt – Foto nimmt nur Bilder.");
    });

    it("keeps none when switched to Messung, and says so", async () => {
      await pick(photo(), pdf());
      chooseType("Messung");

      expect(text()).not.toContain("bereit zum Speichern");
      expect(text()).toContain("2 Dateien entfernt – Messung nimmt keine Dateien.");
    });
  });

  it("offers images, PDF and email on both Nachricht types", () => {
    for (const type of ["Eingehende Nachricht", "Ausgehende Nachricht"]) {
      chooseType(type);
      expect(fileInput()!.getAttribute("accept")).toBe(DOCUMENTS_ACCEPT);
    }
  });

  it("shows no file field on Messung", () => {
    chooseType("Messung");
    expect(fileInput()).toBeNull();
    expect(chooseButton()).toBeUndefined();
  });

  it("never saves files with a Messung", async () => {
    chooseType("Notiz");
    await pick(photo());
    chooseType("Messung");
    setValue("room", "Schlafzimmer");
    setValue("tempC", "19");
    setValue("humidityPct", "70");

    await act(async () => {
      container.querySelector("form")!.requestSubmit();
    });

    expect(addEntryWithAttachments).not.toHaveBeenCalled();
    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ kind: "measurement", attachmentIds: [] }));
  });
});
