import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import {
  addEntry,
  createCase,
  forgetWorkingCopy,
  replaceCase,
} from "@/lib/domain/store";
import { getBehindStatus, recordFileLink, writeBackIfPossible } from "@/lib/case-file/file-link";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("getBehindStatus (task 10.2)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.fileLinks.clear();
  });

  it("reports nothing behind for a case that has never been saved and has no entries", async () => {
    const c = await createCase(VALID_CASE, new Date("2027-01-01T00:00:00.000Z"));
    const status = await getBehindStatus(c.id, 0, c.createdAt);
    expect(status).toBeUndefined();
  });

  it("counts every entry as behind, from the case's own creation, when no file was ever saved", async () => {
    const created = new Date("2027-01-01T00:00:00.000Z");
    const c = await createCase(VALID_CASE, created);
    await addEntry(
      { caseId: c.id, kind: "note", occurredAt: created.toISOString(), text: "one", attachmentIds: [] },
      created,
    );
    await addEntry(
      { caseId: c.id, kind: "note", occurredAt: created.toISOString(), text: "two", attachmentIds: [] },
      created,
    );

    const twoDaysLater = new Date("2027-01-03T00:00:00.000Z");
    const status = await getBehindStatus(c.id, 2, c.createdAt, twoDaysLater);
    expect(status).toEqual({ entriesBehind: 2, daysBehind: 2 });
  });

  it("counts only entries added since the last save, from the save time", async () => {
    const c = await createCase(VALID_CASE, new Date("2027-01-01T00:00:00.000Z"));
    const savedAt = new Date("2027-01-05T00:00:00.000Z");
    await recordFileLink(c.id, 1, savedAt);

    const threeDaysAfterSave = new Date("2027-01-08T00:00:00.000Z");
    const status = await getBehindStatus(c.id, 4, c.createdAt, threeDaysAfterSave);
    expect(status).toEqual({ entriesBehind: 3, daysBehind: 3 });
  });

  it("reports nothing behind once the saved entry count catches up", async () => {
    const c = await createCase(VALID_CASE, new Date("2027-01-01T00:00:00.000Z"));
    await recordFileLink(c.id, 3, new Date("2027-01-02T00:00:00.000Z"));

    const status = await getBehindStatus(c.id, 3, c.createdAt, new Date("2027-01-10T00:00:00.000Z"));
    expect(status).toBeUndefined();
  });

  it("is cleared when the working copy is replaced -- a stale link would compare against the wrong case", async () => {
    const first = await createCase(VALID_CASE);
    await recordFileLink(first.id, 5, new Date());

    const second = await replaceCase({ ...VALID_CASE, name: "A different case" });
    expect(await db.fileLinks.get(first.id)).toBeUndefined();
    expect(await getBehindStatus(second.id, 0, second.createdAt)).toBeUndefined();
  });

  it("is cleared when the working copy is forgotten", async () => {
    const c = await createCase(VALID_CASE);
    await recordFileLink(c.id, 5, new Date());

    await forgetWorkingCopy();
    expect(await db.fileLinks.get(c.id)).toBeUndefined();
  });
});

describe("writeBackIfPossible (task 10.1)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.fileLinks.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // A real FileSystemFileHandle is a host object the browser knows how
  // to structured-clone; a plain object standing in for one in a test
  // carries jest.fn() methods that fake-indexeddb correctly refuses to
  // clone. So these tests stub db.fileLinks.get/put directly rather
  // than round-tripping a fake handle through real storage -- the same
  // category of gap as section 7's canvas downscaling, verified
  // manually instead of under jsdom.

  it("does nothing when there is no held handle -- every mobile browser, and desktop before the first save", async () => {
    const c = await createCase(VALID_CASE);
    expect(await writeBackIfPossible(c.id)).toBe(false);

    await recordFileLink(c.id, 0, new Date()); // saved once, but via the download path -- no handle
    expect(await writeBackIfPossible(c.id)).toBe(false);
  });

  it("does nothing when permission on the handle is not already granted -- there is no user gesture here to escalate it", async () => {
    const c = await createCase(VALID_CASE);
    const handle = {
      queryPermission: jest.fn().mockResolvedValue("prompt"),
      createWritable: jest.fn(),
    } as unknown as FileSystemFileHandle;
    jest.spyOn(db.fileLinks, "get").mockResolvedValue({
      caseId: c.id,
      entryCountAtSave: 0,
      savedAt: new Date().toISOString(),
      handle,
    });

    expect(await writeBackIfPossible(c.id)).toBe(false);
    expect(handle.createWritable).not.toHaveBeenCalled();
  });

  it("writes the current file back and advances the link when permission is granted", async () => {
    const c = await createCase(VALID_CASE, new Date("2027-01-01T00:00:00.000Z"));
    await addEntry(
      {
        caseId: c.id,
        kind: "note",
        occurredAt: "2027-01-01T00:00:00.000Z",
        text: "one",
        attachmentIds: [],
      },
      new Date("2027-01-01T00:00:00.000Z"),
    );

    let written = "";
    const writable = { write: jest.fn((s: string) => (written = s)), close: jest.fn() };
    const handle = {
      queryPermission: jest.fn().mockResolvedValue("granted"),
      createWritable: jest.fn().mockResolvedValue(writable),
    } as unknown as FileSystemFileHandle;
    jest.spyOn(db.fileLinks, "get").mockResolvedValue({
      caseId: c.id,
      entryCountAtSave: 0,
      savedAt: "2027-01-01T00:00:00.000Z",
      handle,
    });
    const put = jest.spyOn(db.fileLinks, "put").mockResolvedValue(c.id);

    const today = new Date("2027-01-02T00:00:00.000Z");
    expect(await writeBackIfPossible(c.id, today)).toBe(true);
    expect(writable.close).toHaveBeenCalled();
    expect(written).toContain("one"); // the entry's own text made it into the rewritten file
    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ handle, entryCountAtSave: 1, savedAt: today.toISOString() }),
    );
  });

  it("fails silently, without throwing, when the write itself fails", async () => {
    const c = await createCase(VALID_CASE);
    const handle = {
      queryPermission: jest.fn().mockResolvedValue("granted"),
      createWritable: jest.fn().mockRejectedValue(new Error("disk full")),
    } as unknown as FileSystemFileHandle;
    jest.spyOn(db.fileLinks, "get").mockResolvedValue({
      caseId: c.id,
      entryCountAtSave: 0,
      savedAt: new Date().toISOString(),
      handle,
    });

    await expect(writeBackIfPossible(c.id)).resolves.toBe(false);
  });
});
