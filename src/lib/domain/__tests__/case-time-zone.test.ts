import { PLAYBOOK_VERSION, RULE_SET_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { createCase, getCase, restoreCaseBundle } from "@/lib/domain/store";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { parseCaseFileHtml } from "@/lib/case-file/parse";
import { deviceTimeZone } from "@/lib/rules/zoned-time";

const db = getDb();

/** fix-local-playbook-times, task 1.2: the zone is pinned at creation and travels with the case. */
describe("the case's time zone (task 1.2)", () => {
  beforeEach(async () => {
    await Promise.all([db.cases.clear(), db.entries.clear(), db.obligations.clear(), db.attachments.clear()]);
  });

  it("keeps the zone a case was created with", async () => {
    const c = await createCase({
      name: "Feuchtigkeit",
      defectType: "damp_mould",
      roomOrLocation: "Bad",
      noticedOn: "2026-01-01",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
      timeZone: deviceTimeZone(),
    });
    expect((await getCase(c.id))?.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it("keeps the zone a case file was saved with when it is opened again", async () => {
    const caseRecord = {
      id: "tz-case",
      name: "Feuchtigkeit",
      defectType: "damp_mould" as const,
      roomOrLocation: "Bad",
      noticedOn: "2026-01-01",
      state: "open" as const,
      createdAt: "2026-01-01T09:00:00.000Z",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
      timeZone: "America/New_York",
    };
    const bundle = parseCaseFileHtml(
      generateCaseFileHtml({ case: caseRecord, entries: [], attachments: [], obligations: [] }),
    );
    await restoreCaseBundle(bundle);
    expect((await getCase("tz-case"))?.timeZone).toBe("America/New_York");
  });
});
