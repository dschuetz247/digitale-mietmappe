import { getCorrectionLinks } from "@/lib/domain/corrections";
import type { Entry } from "@/lib/domain/types";

function entry(overrides: Partial<Entry> & Pick<Entry, "id">): Entry {
  return {
    caseId: "case-1",
    kind: "note",
    occurredAt: "2026-01-01T08:00:00.000Z",
    recordedAt: "2026-01-01T08:00:00.000Z",
    text: "",
    attachmentIds: [],
    deleted: false,
    ...overrides,
  };
}

describe("getCorrectionLinks (task 6.4's two-way marker)", () => {
  it("an entry with no corrections has empty links", () => {
    const original = entry({ id: "a" });
    expect(getCorrectionLinks(original, [original])).toEqual({
      corrects: undefined,
      correctedBy: [],
    });
  });

  it("a correction points to what it corrects", () => {
    const original = entry({ id: "a", text: "Original" });
    const correction = entry({ id: "b", kind: "correction", correctsEntryId: "a" });

    const links = getCorrectionLinks(correction, [original, correction]);
    expect(links.corrects).toBe(original);
  });

  it("the original shows which entry corrects it", () => {
    const original = entry({ id: "a", text: "Original" });
    const correction = entry({ id: "b", kind: "correction", correctsEntryId: "a" });

    const links = getCorrectionLinks(original, [original, correction]);
    expect(links.correctedBy).toEqual([correction]);
  });

  it("a chain of corrections is fully navigable both ways", () => {
    const original = entry({ id: "a", text: "Original" });
    const first = entry({
      id: "b",
      kind: "correction",
      correctsEntryId: "a",
      occurredAt: "2026-01-02T08:00:00.000Z",
    });
    const second = entry({
      id: "c",
      kind: "correction",
      correctsEntryId: "b",
      occurredAt: "2026-01-03T08:00:00.000Z",
    });
    const all = [original, first, second];

    expect(getCorrectionLinks(original, all).correctedBy).toEqual([first]);
    expect(getCorrectionLinks(first, all).corrects).toBe(original);
    expect(getCorrectionLinks(first, all).correctedBy).toEqual([second]);
    expect(getCorrectionLinks(second, all).corrects).toBe(first);
  });
});
