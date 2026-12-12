import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { addEntry, addEntryWithAttachments, createCase, getCase } from "@/lib/domain/store";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("Edge case: clock skew or device clock changed backwards", () => {
  let caseId: string;

  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
    caseId = (await createCase(VALID_CASE)).id;
  });

  it("a new case starts with no clock inconsistency flagged", async () => {
    const caseRecord = await getCase(caseId);
    expect(caseRecord?.clockInconsistent).toBe(false);
  });

  it("still saves an entry whose recordedAt precedes the previous one's, rather than rejecting it", async () => {
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "first", attachmentIds: [] },
      new Date("2027-01-02T00:00:00.000Z"),
    );

    const skewed = await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "second", attachmentIds: [] },
      new Date("2027-01-01T00:00:00.000Z"), // the device clock went backwards
    );

    expect(skewed.text).toBe("second"); // saved, not rejected
  });

  it("flags the case once a recordedAt precedes an existing one", async () => {
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "first", attachmentIds: [] },
      new Date("2027-01-02T00:00:00.000Z"),
    );
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "second", attachmentIds: [] },
      new Date("2027-01-01T00:00:00.000Z"),
    );

    const caseRecord = await getCase(caseId);
    expect(caseRecord?.clockInconsistent).toBe(true);
  });

  it("does not flag the case when entries are recorded in normal, non-decreasing order", async () => {
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "first", attachmentIds: [] },
      new Date("2027-01-01T00:00:00.000Z"),
    );
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-02T00:00:00.000Z", text: "second", attachmentIds: [] },
      new Date("2027-01-02T00:00:00.000Z"),
    );

    const caseRecord = await getCase(caseId);
    expect(caseRecord?.clockInconsistent).toBe(false);
  });

  it("stays flagged once set, even once the clock recovers", async () => {
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "first", attachmentIds: [] },
      new Date("2027-01-02T00:00:00.000Z"),
    );
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-01T00:00:00.000Z", text: "skewed", attachmentIds: [] },
      new Date("2027-01-01T00:00:00.000Z"),
    );
    await addEntry(
      { caseId, kind: "note", occurredAt: "2027-01-03T00:00:00.000Z", text: "recovered", attachmentIds: [] },
      new Date("2027-01-03T00:00:00.000Z"),
    );

    const caseRecord = await getCase(caseId);
    expect(caseRecord?.clockInconsistent).toBe(true);
  });
});

describe("Edge case: storage quota exceeded mid-save", () => {
  let caseId: string;

  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
    caseId = (await createCase(VALID_CASE)).id;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("addEntryWithAttachments leaves no entry behind when writing an attachment fails partway through", async () => {
    jest.spyOn(db.attachments, "add").mockRejectedValue(
      new DOMException("The quota has been exceeded.", "QuotaExceededError"),
    );

    await expect(
      addEntryWithAttachments(
        { caseId, kind: "attachment", occurredAt: new Date().toISOString(), text: "" },
        [{ mimeType: "image/jpeg", byteSize: 4, data: "AAAA" }],
      ),
    ).rejects.toThrow();

    expect(await db.entries.where("caseId").equals(caseId).count()).toBe(0);
  });
});
