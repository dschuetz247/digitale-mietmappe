import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { addEntry, createCase, getWorkingCopySummary, restoreCaseBundle } from "@/lib/domain/store";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { parseCaseFileHtml } from "@/lib/case-file/parse";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("restoreCaseBundle (task 9.2, 9.4)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  it("restores a case exactly as it was at save time", async () => {
    const c = await createCase(VALID_CASE);
    await addEntry({
      caseId: c.id,
      kind: "note",
      occurredAt: new Date().toISOString(),
      text: "Original entry",
      attachmentIds: [],
    });

    const entries = await db.entries.where("caseId").equals(c.id).toArray();
    const obligations = await db.obligations.where("caseId").equals(c.id).toArray();
    const html = generateCaseFileHtml({ case: c, entries, attachments: [], obligations });

    // Simulate a completely fresh session: wipe everything, then load
    // the file back the way opening it for real would.
    await db.cases.clear();
    await db.entries.clear();
    await db.obligations.clear();

    const bundle = parseCaseFileHtml(html);
    await restoreCaseBundle(bundle);

    const summary = await getWorkingCopySummary();
    expect(summary?.case).toEqual(c);
    expect(summary?.entryCount).toBe(1);
    const restoredEntries = await db.entries.where("caseId").equals(c.id).toArray();
    expect(restoredEntries).toEqual(entries);
  });

  it("replaces rather than merges with an existing working copy", async () => {
    const existing = await createCase(VALID_CASE);
    await addEntry({
      caseId: existing.id,
      kind: "note",
      occurredAt: new Date().toISOString(),
      text: "Will be discarded, not merged",
      attachmentIds: [],
    });

    const otherCase = { ...VALID_CASE, name: "A different case entirely" };
    const html = generateCaseFileHtml({
      case: { ...existing, id: "other-case-id", name: otherCase.name },
      entries: [],
      attachments: [],
      obligations: [],
    });
    const bundle = parseCaseFileHtml(html);

    await restoreCaseBundle(bundle);

    const summary = await getWorkingCopySummary();
    expect(summary?.case.name).toBe("A different case entirely");
    expect(summary?.entryCount).toBe(0); // the discarded case's entry is gone, not merged in
  });

  it("opens a file from before photo-room, holding a photo without a room (journal/spec.md)", async () => {
    const existing = await createCase(VALID_CASE);
    const oldPhoto = {
      id: "old-photo",
      caseId: existing.id,
      kind: "attachment" as const,
      occurredAt: "2026-01-02T10:00:00.000Z",
      recordedAt: "2026-01-02T10:05:00.000Z",
      text: "Foto von damals",
      attachmentIds: [],
      deleted: false as const,
    };
    const html = generateCaseFileHtml({ case: existing, entries: [oldPhoto], attachments: [], obligations: [] });

    await restoreCaseBundle(parseCaseFileHtml(html));

    const restored = await db.entries.get("old-photo");
    expect(restored?.kind).toBe("attachment");
    expect(restored?.room).toBeUndefined();
  });
});
