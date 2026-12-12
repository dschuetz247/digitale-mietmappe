import { buildHomeRows } from "@/lib/domain/home-rows";
import { deriveObligations } from "@/lib/rules/engine";
import { PLAYBOOK_VERSION, RULE_SET_VERSION, getPinnedPlaybookSteps, getRules } from "@/lib/rules/load";
import type { Case, Entry, Obligation } from "@/lib/domain/types";
import { caseTimeZone } from "@/lib/rules/zoned-time";

/** Tasks 3.2-3.4, 4.2, 4.3: what the home screen shows, derived from the real engine. */

const CASE: Case = {
  id: "c",
  name: "Feuchtigkeit",
  defectType: "damp_mould",
  roomOrLocation: "Schlafzimmer",
  noticedOn: "2026-01-01",
  state: "open",
  createdAt: "2026-01-01T06:00:00.000Z",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};
const STEPS = getPinnedPlaybookSteps(CASE)!;

function derive(today: Date, entries: Entry[] = [], existing: Obligation[] = []): Obligation[] {
  return deriveObligations({
    caseRecord: CASE,
    entries,
    existingObligations: existing,
    rules: getRules(CASE.ruleSetVersion),
    playbookSteps: STEPS,
    today,
  });
}

function rowsAt(today: Date, obligations: Obligation[], entries: Entry[] = []) {
  return buildHomeRows({ obligations, steps: STEPS, entries, caseCreatedAt: CASE.createdAt, today });
}

describe("home rows (tasks 3.2-3.4, 4.2)", () => {
  it("shows a step that has run for months as one row, the same row count as in its first week", () => {
    const week = new Date("2026-01-06T12:00:00.000Z");
    const months = new Date("2026-04-15T12:00:00.000Z");
    const early = rowsAt(week, derive(week));
    const late = rowsAt(months, derive(months));

    const readings = late.find((r) => r.kind === "step" && r.step.id === "dm-readings");
    expect(readings && readings.kind === "step" && readings.history.length).toBeGreaterThan(100);
    expect(late.filter((r) => r.kind === "step")).toHaveLength(early.filter((r) => r.kind === "step").length);
    // No recurring occurrence appears as a row of its own.
    const recurringIds = STEPS.filter((s) => s.schedule).map((s) => s.id);
    expect(
      late.filter((r) => r.kind === "obligation" && recurringIds.includes(r.obligation.playbookStepId ?? "")),
    ).toEqual([]);
  });

  it("still shows an elapsed reservation of rights as a row of its own after thirty missed readings, ahead of everything open", () => {
    const createdPlus = (days: number, hour = 12) =>
      new Date(Date.UTC(2026, 0, 1 + days, hour)).toISOString();
    // Landlord notified on day 1; the reservation then falls due on day 4 and is never declared.
    const notified: Entry = {
      id: "n1",
      caseId: "c",
      kind: "communication",
      direction: "out",
      counterparty: "Hausverwaltung",
      occurredAt: createdPlus(1),
      recordedAt: createdPlus(1),
      text: "Mangel gemeldet",
      attachmentIds: [],
      deleted: false,
    };
    const day1 = new Date(createdPlus(1));
    const beforeNotice = derive(day1, [notified]);
    const notify = beforeNotice.find((o) => o.kind === "notify_landlord")!;
    const withNotice = beforeNotice.map((o) =>
      o.id === notify.id ? { ...o, state: "done" as const, satisfiedByEntryId: "n1" } : o,
    );
    const today = new Date(createdPlus(20));
    const obligations = derive(today, [notified], withNotice);

    const rows = rowsAt(today, obligations, [notified]);
    const readings = rows.find((r) => r.kind === "step" && r.step.id === "dm-readings");
    expect(readings?.kind === "step" && readings.tally.gaps).toBeGreaterThanOrEqual(30);

    const first = rows[0];
    expect(first.kind).toBe("obligation");
    expect(first.kind === "obligation" && first.obligation.kind).toBe("declare_reservation");
    expect(first.kind === "obligation" && first.obligation.state).toBe("elapsed");
  });

  it("orders step rows with the non-recurring obligations by when the actionable occurrence falls due", () => {
    const today = new Date("2026-01-02T12:00:00.000Z");
    const rows = rowsAt(today, derive(today));
    const open = rows.filter((r) => (r.kind === "step" ? r.current : r.obligation).state === "open");
    const dueTimes = open.map((r) => (r.kind === "step" ? r.current : r.obligation).dueAt);
    expect(dueTimes).toEqual([...dueTimes].sort());
    expect(open.some((r) => r.kind === "step")).toBe(true);
    expect(open.some((r) => r.kind === "obligation")).toBe(true);
  });
});

describe("recorded and gaps are never merged (task 4.3)", () => {
  it("reports recorded and gap counts separately, and never shows a gap as done", () => {
    const today = new Date("2026-01-04T12:00:00.000Z");
    const rows = rowsAt(today, derive(today));
    for (const row of rows) {
      if (row.kind !== "step") continue;
      expect(row.tally.expected).toBe(row.tally.recorded + row.tally.gaps);
      expect(row.history.filter((o) => o.status === "missed").every((o) => o.entryId === undefined)).toBe(true);
      expect(row.current.state).not.toBe("elapsed");
    }
  });
});

describe("the case file takes the unfiltered answer (task 4.4)", () => {
  it("names every missed occurrence as a gap, separately from the satisfied ones", async () => {
    const { generateCaseFileHtml } = await import("@/lib/case-file/render");
    const { deriveStepOccurrences } = await import("@/lib/rules/occurrences");
    const { formatDateTime } = await import("@/lib/strings/format");
    const today = new Date("2026-01-04T12:00:00.000Z");
    const obligations = derive(today);
    const html = generateCaseFileHtml({ case: CASE, entries: [], attachments: [], obligations, today });

    let named = 0;
    for (const step of STEPS.filter((s) => s.schedule)) {
      const missed = deriveStepOccurrences({
        step,
        caseCreatedAt: CASE.createdAt,
        timeZone: caseTimeZone(CASE),
        entries: [],
        obligations,
        today,
      }).filter((o) => o.status === "missed");
      for (const gap of missed) expect(html).toContain(`<li>${formatDateTime(gap.dueAt)}</li>`);
      named += missed.length;
    }
    expect(named).toBeGreaterThan(5); // twice-daily readings and airing over three days
    expect(html).toContain("Nicht erfasste Termine");
    // No recurring occurrence is listed among the one-off deadlines.
    expect(html.split('<section class="series-list">')[0]).not.toContain("Jetzt Thermometer");
  });
});
