import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import {
  InvariantViolationError,
  addEntry,
  createCase,
  forgetWorkingCopy,
  getWorkingCopySummary,
  replaceCase,
} from "@/lib/domain/store";

const db = getDb();

const VALID_CASE = {
  name: "Damp in bedroom",
  defectType: "damp_mould" as const,
  roomOrLocation: "bedroom, north wall",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("case lifecycle (task 5.1-5.3)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  describe("createCase validation (task 5.1)", () => {
    it("creates a valid case", async () => {
      const c = await createCase(VALID_CASE);
      expect(c.state).toBe("open");
    });

    it("rejects an empty name", async () => {
      await expect(createCase({ ...VALID_CASE, name: "" })).rejects.toThrow(
        InvariantViolationError,
      );
    });

    it("rejects a name over 120 characters", async () => {
      await expect(createCase({ ...VALID_CASE, name: "x".repeat(121) })).rejects.toThrow(
        InvariantViolationError,
      );
    });

    it("rejects an empty location", async () => {
      await expect(createCase({ ...VALID_CASE, roomOrLocation: "" })).rejects.toThrow(
        InvariantViolationError,
      );
    });

    it("rejects noticedOn in the future", async () => {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      await expect(createCase({ ...VALID_CASE, noticedOn: tomorrow })).rejects.toThrow(
        InvariantViolationError,
      );
    });

    it("pins both ruleSetVersion and playbookVersion at creation", async () => {
      const c = await createCase(VALID_CASE);
      expect(c.ruleSetVersion).toBe(VALID_CASE.ruleSetVersion);
      expect(c.playbookVersion).toBe(VALID_CASE.playbookVersion);
    });
  });

  describe("one working copy at a time (task 5.2)", () => {
    it("refuses to create a second case while one is open", async () => {
      await createCase(VALID_CASE);
      await expect(createCase({ ...VALID_CASE, name: "Second case" })).rejects.toThrow(
        InvariantViolationError,
      );
    });

    it("getWorkingCopySummary is undefined with no case", async () => {
      await expect(getWorkingCopySummary()).resolves.toBeUndefined();
    });

    it("getWorkingCopySummary reports entry count and last entry time", async () => {
      const c = await createCase(VALID_CASE);
      await addEntry({
        caseId: c.id,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "one",
        attachmentIds: [],
      });
      const entry2 = await addEntry({
        caseId: c.id,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "two",
        attachmentIds: [],
      });

      const summary = await getWorkingCopySummary();
      expect(summary?.entryCount).toBe(2);
      expect(summary?.lastEntryAt).toBe(entry2.recordedAt);
    });

    it("replaceCase discards the previous case entirely rather than merging", async () => {
      const first = await createCase(VALID_CASE);
      await addEntry({
        caseId: first.id,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "will be discarded",
        attachmentIds: [],
      });

      const second = await replaceCase({ ...VALID_CASE, name: "Different case" });

      expect(second.id).not.toBe(first.id);
      const summary = await getWorkingCopySummary();
      expect(summary?.case.id).toBe(second.id);
      expect(summary?.entryCount).toBe(0); // the first case's entries are gone, not merged
    });

    it("replaceCase still validates the new case", async () => {
      await createCase(VALID_CASE);
      await expect(replaceCase({ ...VALID_CASE, name: "" })).rejects.toThrow(
        InvariantViolationError,
      );
    });
  });

  describe("forgetting the working copy (task 5.3)", () => {
    it("clears the case, entries, attachments and obligations", async () => {
      const c = await createCase(VALID_CASE);
      await addEntry({
        caseId: c.id,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "will be forgotten",
        attachmentIds: [],
      });

      await forgetWorkingCopy();

      await expect(getWorkingCopySummary()).resolves.toBeUndefined();
      expect(await db.entries.count()).toBe(0);
      expect(await db.obligations.count()).toBe(0);
    });

    it("does not throw when there is nothing to forget", async () => {
      await expect(forgetWorkingCopy()).resolves.toBeUndefined();
    });
  });
});
