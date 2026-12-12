import { PLAYBOOK_VERSION, RULE_SET_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { listObligationsForCase, openCaseFile, startWorkingCopy } from "@/lib/domain/store";
import { deriveObligations } from "@/lib/rules/engine";
import { getRules } from "@/lib/rules/load";
import type { CaseFileBundle } from "@/lib/case-file/types";
import type { Case, Obligation } from "@/lib/domain/types";

const db = getDb();

/**
 * C81: the "case file opened" and "application start" triggers of
 * obligations-engine/spec.md's "Recompute on exactly five triggers" --
 * exercised through the functions the screens call, not by calling the
 * recompute directly.
 */

const CREATED = new Date("2027-01-04T09:00:00.000Z");
const SAVED = new Date("2027-01-05T09:00:00.000Z"); // notify_landlord (day 3) still open
const OPENED = new Date("2027-01-19T09:00:00.000Z"); // a fortnight later

const CASE: Case = {
  id: "trigger-case",
  name: "Feuchtigkeit",
  defectType: "damp_mould",
  roomOrLocation: "Bad",
  noticedOn: "2027-01-04",
  state: "open",
  createdAt: CREATED.toISOString(),
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
  timeZone: "Europe/Berlin",
};

function bundleSavedAt(savedAt: Date, obligations?: Obligation[]): CaseFileBundle {
  return {
    format: "mieter-buddy-case",
    formatVersion: 1,
    ruleSetVersion: RULE_SET_VERSION,
    playbookVersion: PLAYBOOK_VERSION,
    entryCount: 0,
    case: CASE,
    entries: [],
    attachments: [],
    obligations:
      obligations ??
      deriveObligations({
        caseRecord: CASE,
        entries: [],
        existingObligations: [],
        rules: getRules(RULE_SET_VERSION),
        playbookSteps: undefined,
        today: savedAt,
      }),
  };
}

describe("recompute triggers (C81)", () => {
  beforeEach(async () => {
    await Promise.all([db.cases.clear(), db.entries.clear(), db.obligations.clear(), db.attachments.clear(), db.fileLinks.clear()]);
  });

  it("opening a case file saved a fortnight ago shows what fell due meanwhile as elapsed", async () => {
    const bundle = bundleSavedAt(SAVED);
    expect(bundle.obligations.find((o) => o.kind === "notify_landlord")?.state).toBe("open");

    await openCaseFile(bundle, OPENED);

    const obligations = await listObligationsForCase(CASE.id);
    expect(obligations.find((o) => o.kind === "notify_landlord")?.state).toBe("elapsed");
    expect(obligations.some((o) => o.kind === "playbook_step")).toBe(true); // derived, though the file carried none
  });

  it("keeps a done obligation from the file as done", async () => {
    const [notify] = bundleSavedAt(SAVED).obligations;
    const done: Obligation = { ...notify, state: "done", satisfiedByEntryId: "letter" };
    await openCaseFile(bundleSavedAt(SAVED, [done]), OPENED);
    expect((await listObligationsForCase(CASE.id)).find((o) => o.kind === "notify_landlord")?.state).toBe("done");
  });

  it("recomputes the working copy when the application starts", async () => {
    await db.cases.add(CASE);
    await db.obligations.bulkAdd(bundleSavedAt(SAVED).obligations);

    const summary = await startWorkingCopy(OPENED);

    expect(summary?.case.id).toBe(CASE.id);
    expect((await listObligationsForCase(CASE.id)).find((o) => o.kind === "notify_landlord")?.state).toBe("elapsed");
  });

  it("starts without recomputing a case pinned to a version the application does not carry", async () => {
    await db.cases.add({ ...CASE, ruleSetVersion: "2000-01-01.1" });
    await expect(startWorkingCopy(OPENED)).resolves.toBeDefined();
    expect(await listObligationsForCase(CASE.id)).toEqual([]);
  });

  it("starts with nothing when there is no working copy", async () => {
    await expect(startWorkingCopy(OPENED)).resolves.toBeUndefined();
  });
});
