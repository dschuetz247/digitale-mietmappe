import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { EntryForm } from "@/components/entry-form";
import { addEntry } from "@/lib/domain/store";
import { de } from "@/lib/strings/de";

/**
 * journal/spec.md (photo-room), "A photograph records its room": the room
 * field appears for Foto, is required with a reason, offers the rooms
 * already used in the case, and is not asked of other types.
 */

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("../../lib/domain/store", () => ({
  ...jest.requireActual("../../lib/domain/store"),
  listEntriesForCase: jest.fn(async () =>
    [
      { kind: "measurement", measurement: { room: "Schlafzimmer", tempC: 18, humidityPct: 70 } },
      { kind: "ventilation", ventilation: { room: "Bad", durationMin: 5 } },
      { kind: "attachment", room: "Flur" },
      { kind: "measurement", measurement: { room: "Schlafzimmer", tempC: 19, humidityPct: 68 } },
      { kind: "note" },
    ].map((e, i) => ({
      id: `e${i}`,
      caseId: "c1",
      occurredAt: `2026-10-0${i + 1}T08:00:00.000Z`,
      recordedAt: `2026-10-0${i + 1}T08:05:00.000Z`,
      text: "",
      attachmentIds: [],
      deleted: false,
      ...e,
    })),
  ),
  addEntry: jest.fn(async () => ({ id: "e1" })),
  addEntryWithAttachments: jest.fn(async () => ({ entry: { id: "e1" }, attachments: [] })),
}));
jest.mock("../../lib/case-file/file-link", () => ({ writeBackIfPossible: jest.fn(async () => {}) }));
jest.mock("../../lib/attachments/case-file-size", () => ({
  ...jest.requireActual("../../lib/attachments/case-file-size"),
  estimateCaseFileSize: jest.fn(async () => ({ totalBytes: 0, exceedsWarningThreshold: false, largestEntries: [] })),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("EntryForm photo room", () => {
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

  function setValue(id: string, value: string) {
    const input = container.querySelector<HTMLInputElement>(`#${id}`)!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  const roomField = () => container.querySelector<HTMLInputElement>("#photoRoom");
  const submit = () => act(async () => container.querySelector("form")!.requestSubmit());

  it("asks for the room on Foto, under the room label", () => {
    chooseType("Foto");
    expect(roomField()).not.toBeNull();
    expect(container.querySelector('label[for="photoRoom"]')?.textContent).toBe(de.entryForm.roomLabel);
  });

  it.each(["Notiz", "Eingehende Nachricht"])("asks no photo room on %s", (type) => {
    chooseType(type);
    expect(roomField()).toBeNull();
  });

  it("keeps the room typed when the type changes and comes back", () => {
    chooseType("Foto");
    setValue("photoRoom", "Küche");
    chooseType("Notiz");
    chooseType("Foto");
    expect(roomField()!.value).toBe("Küche");
  });

  it("offers the rooms already used in the case, once each and sorted", () => {
    chooseType("Foto");
    const listId = roomField()!.getAttribute("list")!;
    const offered = [...document.querySelectorAll(`#${listId} option`)].map((o) => o.getAttribute("value"));
    expect(offered).toEqual(["Bad", "Flur", "Schlafzimmer"]);
  });

  it("refuses a photo without a room, saying why, with the field marked and focused", async () => {
    chooseType("Foto");
    await submit();
    expect(addEntry).not.toHaveBeenCalled();
    expect(container.textContent).toContain(de.refusals.photoRoomMissing);
    expect(roomField()!.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(roomField());
  });

  it("saves a photo with its room", async () => {
    chooseType("Foto");
    setValue("photoRoom", "Schlafzimmer");
    await submit();
    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ kind: "attachment", room: "Schlafzimmer" }));
  });
});
