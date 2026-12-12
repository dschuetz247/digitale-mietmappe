import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { createCase, addEntryWithAttachments } from "@/lib/domain/store";
import { CASE_FILE_WARNING_BYTES, estimateCaseFileSize } from "@/lib/attachments/case-file-size";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("estimateCaseFileSize (task 7.3)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  it("is zero for a case with no attachments", async () => {
    const c = await createCase(VALID_CASE);
    const estimate = await estimateCaseFileSize(c.id);
    expect(estimate.totalBytes).toBe(0);
    expect(estimate.exceedsWarningThreshold).toBe(false);
    expect(estimate.largestEntries).toEqual([]);
  });

  it("sums attachment data across entries and ranks the largest", async () => {
    const c = await createCase(VALID_CASE);
    const { entry: small } = await addEntryWithAttachments(
      { caseId: c.id, kind: "attachment", room: "Schlafzimmer", occurredAt: new Date().toISOString(), text: "" }, // room: requirement change (photo-room)
      [{ mimeType: "image/jpeg", byteSize: 10, data: "A".repeat(100) }],
    );
    const { entry: large } = await addEntryWithAttachments(
      { caseId: c.id, kind: "attachment", room: "Schlafzimmer", occurredAt: new Date().toISOString(), text: "" }, // room: requirement change (photo-room)
      [{ mimeType: "image/jpeg", byteSize: 10, data: "B".repeat(1000) }],
    );

    const estimate = await estimateCaseFileSize(c.id);
    expect(estimate.totalBytes).toBe(1100);
    expect(estimate.largestEntries[0].entryId).toBe(large.id);
    expect(estimate.largestEntries[1].entryId).toBe(small.id);
  });

  it("fires the warning once the total exceeds 50MB", async () => {
    const c = await createCase(VALID_CASE);
    await addEntryWithAttachments(
      { caseId: c.id, kind: "attachment", room: "Schlafzimmer", occurredAt: new Date().toISOString(), text: "" }, // room: requirement change (photo-room)
      [{ mimeType: "image/jpeg", byteSize: 1, data: "A".repeat(CASE_FILE_WARNING_BYTES + 1) }],
    );

    const estimate = await estimateCaseFileSize(c.id);
    expect(estimate.exceedsWarningThreshold).toBe(true);
  });
});
