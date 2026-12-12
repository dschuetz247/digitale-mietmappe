import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { MieterBuddyDB, getDb } from "@/lib/domain/db";
import {
  InvariantViolationError,
  addAttachment,
  addEntry,
  addObligation,
  createCase,
  listEntriesForCase,
} from "@/lib/domain/store";

const db = getDb();

// Relative to "now" so this suite never rots into "occurredAt in the
// future" as real time passes -- an earlier version of this file used
// hardcoded 2027 dates lifted from the requirements doc's illustrative
// scenarios, which broke the moment the wall clock caught up to them.
function daysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
}
const TODAY = new Date().toISOString().slice(0, 10);

async function newCase(overrides: Partial<Parameters<typeof createCase>[0]> = {}) {
  return createCase({
    name: "Damp",
    defectType: "damp_mould",
    roomOrLocation: "bathroom",
    noticedOn: daysAgo(10).slice(0, 10),
    ruleSetVersion: RULE_SET_VERSION,
    playbookVersion: PLAYBOOK_VERSION,
    ...overrides,
  });
}

describe("store layer", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  // Task 2.1: schema creates without error, and a case can be created.
  it("creates the schema and a case without error", async () => {
    const created = await newCase({ name: "Damp in bedroom", roomOrLocation: "bedroom, north wall" });

    expect(created.id).toBeTruthy();
    expect(created.state).toBe("open");
  });

  // Invariant 1: Entry/Attachment are never updated or deleted -- there
  // is structurally no function to do so.
  it("exposes no update or delete function for entries or attachments", async () => {
    const storeModule = await import("@/lib/domain/store");
    const exported = Object.keys(storeModule);

    expect(exported).not.toEqual(
      expect.arrayContaining(["updateEntry", "deleteEntry"]),
    );
    expect(exported).not.toEqual(
      expect.arrayContaining(["updateAttachment", "deleteAttachment"]),
    );
  });

  // Invariant 2: occurredAt <= recordedAt.
  it("rejects an entry with occurredAt in the future", async () => {
    const c = await newCase();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await expect(
      addEntry({
        caseId: c.id,
        kind: "note",
        occurredAt: tomorrow,
        text: "not yet",
        attachmentIds: [],
      }),
    ).rejects.toThrow(InvariantViolationError);
  });

  it("accepts an entry recorded days after it occurred", async () => {
    const c = await newCase();
    const occurredAt = daysAgo(5);

    const entry = await addEntry({
      caseId: c.id,
      kind: "note",
      occurredAt,
      text: "Recorded late on purpose",
      attachmentIds: [],
    });

    expect(entry.occurredAt).toBe(occurredAt);
    expect(new Date(entry.recordedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(entry.occurredAt).getTime(),
    );
  });

  // Invariant 3: every Obligation has a non-empty ruleSetVersion.
  it("rejects an obligation with an empty ruleSetVersion", async () => {
    const c = await newCase();

    await expect(
      addObligation({
        caseId: c.id,
        kind: "notify_landlord",
        dueOn: TODAY,
        dueAt: new Date().toISOString(),
        label: "Notify the landlord",
        state: "open",
        ruleSetVersion: "",
      }),
    ).rejects.toThrow(InvariantViolationError);
  });

  // Invariant 4: an Attachment exists only with a parent Entry.
  it("rejects an attachment whose entryId does not reference an existing entry", async () => {
    const c = await newCase();

    await expect(
      addAttachment({
        caseId: c.id,
        entryId: "does-not-exist",
        mimeType: "image/jpeg",
        byteSize: 1024,
        data: "base64==",
      }),
    ).rejects.toThrow(InvariantViolationError);
  });

  it("accepts an attachment on an entry that exists", async () => {
    const c = await newCase();
    const entry = await addEntry({
      caseId: c.id,
      kind: "attachment",
      room: "Schlafzimmer", // requirement change (photo-room): a new photo records its room
      occurredAt: daysAgo(2),
      text: "Photo of the wall",
      attachmentIds: [],
    });

    const attachment = await addAttachment({
      caseId: c.id,
      entryId: entry.id,
      mimeType: "image/jpeg",
      byteSize: 2048,
      data: "base64==",
    });

    expect(attachment.metadataPreserved).toBe(false);
  });

  // Task 2.3: written immediately, and a fresh connection (standing in
  // for a refresh / a reopened tab) sees it.
  it("persists an entry across a fresh database connection", async () => {
    const c = await newCase();
    await addEntry({
      caseId: c.id,
      kind: "note",
      occurredAt: daysAgo(1),
      text: "Recorded before closing the tab",
      attachmentIds: [],
    });

    // A brand-new Dexie instance against the same database name --
    // nothing here is shared in-process except the underlying
    // IndexedDB, which is exactly the point of the test.
    const reopened = new MieterBuddyDB(db.name);
    const entries = await reopened.entries.where("caseId").equals(c.id).toArray();
    await reopened.close();

    expect(entries).toHaveLength(1);
    expect(entries[0].text).toBe("Recorded before closing the tab");
  });

  it("lists a case's entries sorted by occurredAt", async () => {
    const c = await newCase();
    await addEntry({
      caseId: c.id,
      kind: "note",
      occurredAt: daysAgo(1),
      text: "second",
      attachmentIds: [],
    });
    await addEntry({
      caseId: c.id,
      kind: "note",
      occurredAt: daysAgo(3),
      text: "first",
      attachmentIds: [],
    });

    const entries = await listEntriesForCase(c.id);
    expect(entries.map((e) => e.text)).toEqual(["first", "second"]);
  });
});
