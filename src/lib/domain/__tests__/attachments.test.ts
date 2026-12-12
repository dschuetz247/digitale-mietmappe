import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import {
  InvariantViolationError,
  addAttachment,
  addEntry,
  addEntryWithAttachments,
  createCase,
  listAttachmentsForEntry,
} from "@/lib/domain/store";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("attachments (task 7.1)", () => {
  let caseId: string;

  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
    caseId = (await createCase(VALID_CASE)).id;
  });

  it("resolves the entry/attachment forward-reference: the entry carries the attachment's real id", async () => {
    const { entry, attachments } = await addEntryWithAttachments(
      {
        caseId,
        kind: "attachment",
        room: "Schlafzimmer", // requirement change (photo-room): a new photo records its room
        occurredAt: new Date().toISOString(),
        text: "Photo of the wall",
      },
      [{ mimeType: "image/jpeg", byteSize: 1024, data: "ZmFrZQ==", originalFileName: "wall.jpg" }],
    );

    expect(attachments).toHaveLength(1);
    expect(entry.attachmentIds).toEqual([attachments[0].id]);
    expect(attachments[0].entryId).toBe(entry.id);

    const relinked = await listAttachmentsForEntry(entry.id);
    expect(relinked).toHaveLength(1);
    expect(relinked[0].metadataPreserved).toBe(false);
  });

  it("supports multiple attachments on one entry", async () => {
    const { entry, attachments } = await addEntryWithAttachments(
      { caseId, kind: "attachment", room: "Schlafzimmer", occurredAt: new Date().toISOString(), text: "" }, // room: requirement change (photo-room)
      [
        { mimeType: "image/jpeg", byteSize: 100, data: "AAAA" },
        { mimeType: "application/pdf", byteSize: 200, data: "BBBB" },
      ],
    );

    expect(attachments).toHaveLength(2);
    expect(entry.attachmentIds).toHaveLength(2);
  });

  it("addAttachment still rejects one whose parent entry doesn't exist", async () => {
    await expect(
      addAttachment({
        caseId,
        entryId: "does-not-exist",
        mimeType: "image/jpeg",
        byteSize: 1,
        data: "AA==",
      }),
    ).rejects.toThrow(InvariantViolationError);
  });

  it("an ordinary addEntry (no attachments) still works unchanged", async () => {
    const entry = await addEntry({
      caseId,
      kind: "note",
      occurredAt: new Date().toISOString(),
      text: "no attachments here",
      attachmentIds: [],
    });
    expect(entry.attachmentIds).toEqual([]);
  });
});
