import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { addAttachment, addEntry, createCase } from "@/lib/domain/store";
import {
  WORKING_COPY_WARNING_BYTES,
  estimateWorkingCopyUsage,
  isQuotaExceededError,
} from "@/lib/domain/storage-budget";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("estimateWorkingCopyUsage (platform-storage/spec.md: warn at 150MB of 200MB)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
  });

  it("does not warn for a small working copy", async () => {
    const caseId = (await createCase(VALID_CASE)).id;
    const entry = await addEntry({
      caseId,
      kind: "attachment",
      room: "Schlafzimmer", // requirement change (photo-room): a new photo records its room
      occurredAt: new Date().toISOString(),
      text: "",
      attachmentIds: [],
    });
    await addAttachment({ caseId, entryId: entry.id, mimeType: "image/jpeg", byteSize: 4, data: "AAAA" });

    const estimate = await estimateWorkingCopyUsage();
    expect(estimate.exceedsWarningThreshold).toBe(false);
  });

  it("warns once attachment payloads exceed 150MB", async () => {
    const caseId = (await createCase(VALID_CASE)).id;
    const entry = await addEntry({
      caseId,
      kind: "attachment",
      room: "Schlafzimmer", // requirement change (photo-room): a new photo records its room
      occurredAt: new Date().toISOString(),
      text: "",
      attachmentIds: [],
    });
    await addAttachment({
      caseId,
      entryId: entry.id,
      mimeType: "image/jpeg",
      byteSize: WORKING_COPY_WARNING_BYTES + 1,
      data: "A".repeat(WORKING_COPY_WARNING_BYTES + 1),
    });

    const estimate = await estimateWorkingCopyUsage();
    expect(estimate.exceedsWarningThreshold).toBe(true);
    expect(estimate.totalBytes).toBe(WORKING_COPY_WARNING_BYTES + 1);
  });
});

describe("isQuotaExceededError", () => {
  it("recognises the DOMException IndexedDB throws on a quota failure", () => {
    expect(isQuotaExceededError(new DOMException("full", "QuotaExceededError"))).toBe(true);
  });

  it("does not mistake an unrelated error for a quota failure", () => {
    expect(isQuotaExceededError(new Error("something else"))).toBe(false);
    expect(isQuotaExceededError(new DOMException("nope", "NotFoundError"))).toBe(false);
  });
});
