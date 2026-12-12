import { recordedLateByDays } from "@/lib/domain/entry-display";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { PLAYBOOK_VERSION, RULE_SET_VERSION } from "@/lib/rules/load";
import { de } from "@/lib/strings/de";
import { formatDateTime } from "@/lib/strings/format";
import type { Case, Entry } from "@/lib/domain/types";

/** Task 3.2: the entry view and the case file read one entry by the same rules. */

const CASE: Case = {
  id: "c",
  name: "Feuchtigkeit",
  defectType: "damp_mould",
  roomOrLocation: "Bad",
  noticedOn: "2026-01-01",
  state: "open",
  createdAt: "2026-01-01T09:00:00.000Z",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

const late: Entry = {
  id: "e",
  caseId: "c",
  kind: "note",
  occurredAt: "2026-01-02T08:00:00.000Z",
  recordedAt: "2026-01-06T08:00:00.000Z",
  text: "Wasserfleck an der Decke",
  attachmentIds: [],
  deleted: false,
};

describe("recordedLateByDays", () => {
  it("marks an entry only when it was recorded more than 48 hours after it happened", () => {
    expect(recordedLateByDays(late)).toBe(4);
    expect(recordedLateByDays({ occurredAt: late.occurredAt, recordedAt: "2026-01-04T07:59:00.000Z" })).toBeUndefined();
  });

  it("gives the case file the same marker and times the entry view shows", () => {
    const html = generateCaseFileHtml({ case: CASE, entries: [late], attachments: [], obligations: [] });
    expect(html).toContain(de.caseFile.recordedLater(recordedLateByDays(late)!));
    expect(html).toContain(formatDateTime(late.occurredAt));
    expect(html).toContain(formatDateTime(late.recordedAt));
  });
});
