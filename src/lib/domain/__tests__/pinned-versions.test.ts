import { PLAYBOOK_VERSION, RULE_SET_VERSION, UnsupportedVersionError } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import { addEntry, createCase, listObligationsForCase, recomputeObligations } from "@/lib/domain/store";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { CaseFileRefusedError, parseCaseFileHtml } from "@/lib/case-file/parse";
import type { Case } from "@/lib/domain/types";

const db = getDb();

/**
 * Task 1.6 (C76): a case is derived only against the versions it is
 * pinned to, and one pinned to a version this application does not
 * carry is refused -- never silently re-derived against the bundled
 * rule set (obligations-engine/spec.md).
 */

const ENGLISH_VERSION = "2027-03-01.2";

const PINNED_TO_ENGLISH: Case = {
  id: "case-old",
  name: "Feuchtigkeit Schlafzimmer",
  defectType: "damp_mould",
  roomOrLocation: "Schlafzimmer",
  noticedOn: "2026-01-01",
  state: "open",
  createdAt: "2026-01-01T09:00:00.000Z",
  ruleSetVersion: ENGLISH_VERSION,
  playbookVersion: ENGLISH_VERSION,
};

describe("pinned rule-set and playbook versions (task 1.6)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.obligations.clear();
  });

  it("no longer bundles the English version", () => {
    expect(RULE_SET_VERSION).not.toBe(ENGLISH_VERSION);
    expect(PLAYBOOK_VERSION).not.toBe(ENGLISH_VERSION);
  });

  it("refuses to open a case file pinned to the English version, naming it", () => {
    const html = generateCaseFileHtml({ case: PINNED_TO_ENGLISH, entries: [], attachments: [], obligations: [] });
    expect(() => parseCaseFileHtml(html)).toThrow(CaseFileRefusedError);
    expect(() => parseCaseFileHtml(html)).toThrow(ENGLISH_VERSION);
  });

  it("refuses to re-derive a working copy pinned to a version it does not carry, and changes nothing", async () => {
    await db.cases.add(PINNED_TO_ENGLISH);
    await expect(recomputeObligations(PINNED_TO_ENGLISH.id)).rejects.toThrow(UnsupportedVersionError);
    expect(await listObligationsForCase(PINNED_TO_ENGLISH.id)).toEqual([]);
  });

  it("stamps every obligation with the version that produced it", async () => {
    const c = await createCase(
      {
        name: "Feuchtigkeit",
        defectType: "damp_mould",
        roomOrLocation: "Bad",
        noticedOn: "2026-01-01",
        ruleSetVersion: RULE_SET_VERSION,
        playbookVersion: PLAYBOOK_VERSION,
      },
      new Date("2026-01-01T09:00:00.000Z"),
    );
    await addEntry(
      {
        caseId: c.id,
        kind: "note",
        occurredAt: "2026-01-03T09:00:00.000Z",
        text: "Hausverwaltung erinnern",
        followUpOn: "2026-01-10",
        attachmentIds: [],
      },
      new Date("2026-01-03T09:00:00.000Z"),
    );

    const obligations = await listObligationsForCase(c.id);
    expect(obligations.length).toBeGreaterThan(0);
    expect(obligations.every((o) => o.ruleSetVersion === RULE_SET_VERSION)).toBe(true);
  });
});
