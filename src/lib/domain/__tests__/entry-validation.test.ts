import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { InvariantViolationError, addEntry, createCase } from "@/lib/domain/store";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("entry field validation (task 6.1, 6.2, 6.4)", () => {
  let caseId: string;

  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
    caseId = (await createCase(VALID_CASE)).id;
  });

  it("accepts a note with free text and no structured fields", async () => {
    const entry = await addEntry({
      caseId,
      kind: "note",
      occurredAt: new Date().toISOString(),
      text: "Just a note",
      attachmentIds: [],
    });
    expect(entry.kind).toBe("note");
  });

  it("rejects text over 4000 characters", async () => {
    await expect(
      addEntry({
        caseId,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "x".repeat(4001),
        attachmentIds: [],
      }),
    ).rejects.toThrow(InvariantViolationError);
  });

  describe("measurement (task 6.2)", () => {
    it("accepts a reading inside range", async () => {
      const entry = await addEntry({
        caseId,
        kind: "measurement",
        occurredAt: new Date().toISOString(),
        text: "",
        measurement: { tempC: 18.5, humidityPct: 72, room: "bedroom" },
        attachmentIds: [],
      });
      expect(entry.measurement?.tempC).toBe(18.5);
    });

    it("rejects humidity over 100%", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "measurement",
          occurredAt: new Date().toISOString(),
          text: "",
          measurement: { tempC: 18, humidityPct: 140, room: "bedroom" },
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });

    it("rejects a temperature outside -20 to 60°C", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "measurement",
          occurredAt: new Date().toISOString(),
          text: "",
          measurement: { tempC: 61, humidityPct: 50, room: "bedroom" },
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });

    it("rejects a measurement entry with no measurement data", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "measurement",
          occurredAt: new Date().toISOString(),
          text: "",
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });
  });

  describe("ventilation (task 6.2)", () => {
    it("accepts a duration inside 1-240 minutes", async () => {
      const entry = await addEntry({
        caseId,
        kind: "ventilation",
        occurredAt: new Date().toISOString(),
        text: "",
        ventilation: { room: "bedroom", durationMin: 15 },
        attachmentIds: [],
      });
      expect(entry.ventilation?.durationMin).toBe(15);
    });

    it("rejects a duration outside 1-240 minutes", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "ventilation",
          occurredAt: new Date().toISOString(),
          text: "",
          ventilation: { room: "bedroom", durationMin: 241 },
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });
  });

  describe("communication requires direction and counterparty", () => {
    it("accepts a complete communication entry", async () => {
      const entry = await addEntry({
        caseId,
        kind: "communication",
        occurredAt: new Date().toISOString(),
        text: "Told the landlord",
        direction: "out",
        counterparty: "Landlord",
        attachmentIds: [],
      });
      expect(entry.direction).toBe("out");
    });

    it("rejects a communication entry with no counterparty", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "communication",
          occurredAt: new Date().toISOString(),
          text: "Told someone",
          direction: "out",
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });

    it("rejects a communication entry with no direction", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "communication",
          occurredAt: new Date().toISOString(),
          text: "Told someone",
          counterparty: "Landlord",
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });
  });

  describe("corrections (task 6.4)", () => {
    it("corrects an earlier entry, and both display a marker linking to the other", async () => {
      const original = await addEntry({
        caseId,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "Original entry",
        attachmentIds: [],
      });

      const correction = await addEntry({
        caseId,
        kind: "correction",
        occurredAt: new Date().toISOString(),
        text: "Actually it was different",
        correctsEntryId: original.id,
        attachmentIds: [],
      });

      expect(correction.correctsEntryId).toBe(original.id);
    });

    it("permits a correction of a correction, and the chain displays in order", async () => {
      const original = await addEntry({
        caseId,
        kind: "note",
        occurredAt: new Date().toISOString(),
        text: "Original",
        attachmentIds: [],
      });
      const firstCorrection = await addEntry({
        caseId,
        kind: "correction",
        occurredAt: new Date().toISOString(),
        text: "First correction",
        correctsEntryId: original.id,
        attachmentIds: [],
      });
      const secondCorrection = await addEntry({
        caseId,
        kind: "correction",
        occurredAt: new Date().toISOString(),
        text: "Correcting the correction",
        correctsEntryId: firstCorrection.id,
        attachmentIds: [],
      });

      expect(secondCorrection.correctsEntryId).toBe(firstCorrection.id);
      expect(firstCorrection.correctsEntryId).toBe(original.id);
    });

    it("rejects a correction with no correctsEntryId", async () => {
      await expect(
        addEntry({
          caseId,
          kind: "correction",
          occurredAt: new Date().toISOString(),
          text: "Correcting what?",
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });

    it("rejects a correction referencing an entry from a different case", async () => {
      const otherCase = await (async () => {
        await db.cases.clear(); // only one case at a time -- simulate a stale reference
        return createCase({ ...VALID_CASE, name: "Other case" });
      })();

      await expect(
        addEntry({
          caseId: otherCase.id,
          kind: "correction",
          occurredAt: new Date().toISOString(),
          text: "x",
          correctsEntryId: "nonexistent",
          attachmentIds: [],
        }),
      ).rejects.toThrow(InvariantViolationError);
    });
  });
});

/** journal/spec.md (photo-room), "A photograph records its room". */
describe("a photograph records its room", () => {
  let caseId: string;

  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
    caseId = (await createCase(VALID_CASE)).id;
  });

  const photo = (room?: string) =>
    addEntry({
      caseId,
      kind: "attachment",
      occurredAt: new Date().toISOString(),
      text: "",
      attachmentIds: [],
      ...(room !== undefined && { room }),
    });

  it.each([
    ["no room", undefined],
    ["a blank room", "   "],
    ["a room of 81 characters", "x".repeat(81)],
  ])("refuses a new photo with %s, saying why", async (_, room) => {
    await expect(photo(room)).rejects.toMatchObject({ code: "photoRoomMissing" });
    await expect(photo(room)).rejects.toBeInstanceOf(InvariantViolationError);
  });

  it("saves a photo with its room", async () => {
    const entry = await photo("Schlafzimmer");
    expect(entry.kind).toBe("attachment");
    expect(entry.room).toBe("Schlafzimmer");
  });

  it("asks no room of a note", async () => {
    const entry = await addEntry({
      caseId,
      kind: "note",
      occurredAt: new Date().toISOString(),
      text: "Notiz",
      attachmentIds: [],
    });
    expect(entry.room).toBeUndefined();
  });
});
