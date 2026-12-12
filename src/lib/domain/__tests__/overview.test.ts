import {
  deriveOverview,
  localDateKey,
  overviewPage,
  overviewPageCount,
  WEEKS_PER_PAGE,
} from "@/lib/domain/overview";
import { deriveStepOccurrences, tallyOccurrences } from "@/lib/rules/occurrences";
import { deriveObligations } from "@/lib/rules/engine";
import { PLAYBOOK_VERSION, RULE_SET_VERSION, getPinnedPlaybookSteps, getRules } from "@/lib/rules/load";
import type { PlaybookStep } from "@/lib/rules/schema";
import type { Case, Entry, Obligation } from "@/lib/domain/types";
import { caseTimeZone } from "@/lib/rules/zoned-time";

/** add-overview-heatmap, tasks 1.1-1.5 and the paging behind 2.1/2.3. */

// Local-time helpers, so the tests hold in any time zone.
const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min);
const iso = (y: number, m: number, d: number, h = 0, min = 0) => local(y, m, d, h, min).toISOString();

const TWICE_DAILY: PlaybookStep = {
  id: "readings",
  label: "Ablesen",
  hint: "Hinweis",
  promptAfterDays: 0,
  schedule: { everyDays: 1, atTimes: ["08:00", "20:00"] },
  expectedEntryKind: "measurement",
};

function entry(id: string, occurredAt: string, over: Partial<Entry> = {}): Entry {
  return {
    id,
    caseId: "c",
    kind: "measurement",
    occurredAt,
    recordedAt: occurredAt,
    text: "",
    measurement: { tempC: 19, humidityPct: 70, room: "Bad" },
    attachmentIds: [],
    playbookStepId: "readings",
    deleted: false,
    ...over,
  };
}

function oneOff(over: Partial<Obligation> & Pick<Obligation, "id" | "state" | "dueAt">): Obligation {
  return {
    caseId: "c",
    kind: "follow_up",
    dueOn: over.dueAt.slice(0, 10),
    label: "Nachfassen",
    ruleSetVersion: RULE_SET_VERSION,
    createdAt: over.dueAt,
    ...over,
  };
}

// The engine schedules atTimes in UTC (a known, separately tracked
// defect); the derivation follows it, so derive the case start from it.
const CREATED_AT = "2026-03-02T00:00:00.000Z"; // a Monday

describe("deriveOverview (tasks 1.1-1.3)", () => {
  it("counts a surplus reading on one day and a missed one on the next as one gap, not zero", () => {
    const today = new Date("2026-03-04T12:00:00.000Z");
    const entries = [
      entry("a", "2026-03-02T08:05:00.000Z"),
      entry("b", "2026-03-02T09:00:00.000Z"), // surplus in the 08:00 window
      entry("c", "2026-03-02T20:05:00.000Z"),
      // Tuesday: nothing
    ];
    const overview = deriveOverview({
      caseRecord: { createdAt: CREATED_AT, noticedOn: "2026-03-02" },
      steps: [TWICE_DAILY],
      entries,
      obligations: [],
      today,
    });
    const all = [...overview.days.values()].flatMap((d) => d.due);
    expect(all.filter((d) => d.status === "missed")).toHaveLength(2); // Tuesday 08:00 and 20:00
    expect(all.filter((d) => d.status === "recorded")).toHaveLength(2); // Monday's two, not three
  });

  it("counts one-off obligations by stored state, leaving a dismissed follow-up out of every day", () => {
    const today = new Date("2026-03-10T12:00:00.000Z");
    const obligations = [
      oneOff({ id: "done", state: "done", dueAt: "2026-03-05T10:00:00.000Z" }),
      oneOff({ id: "late", state: "elapsed", dueAt: "2026-03-06T10:00:00.000Z" }),
      oneOff({ id: "gone", state: "dismissed", dueAt: "2026-03-07T10:00:00.000Z" }),
      oneOff({ id: "ahead", state: "open", dueAt: "2026-03-20T10:00:00.000Z" }),
    ];
    const overview = deriveOverview({
      caseRecord: { createdAt: CREATED_AT, noticedOn: "2026-03-02" },
      steps: [],
      entries: [],
      obligations,
      today,
    });
    const all = [...overview.days.values()].flatMap((d) => d.due);
    expect(all.map((d) => d.status).sort()).toEqual(["missed", "recorded"]);
  });

  it("reads a day with only a note as nothing due, with an entry", () => {
    const note = entry("n", iso(2026, 3, 5, 15), { kind: "note", playbookStepId: undefined, measurement: undefined });
    const overview = deriveOverview({
      caseRecord: { createdAt: CREATED_AT, noticedOn: "2026-03-02" },
      steps: [],
      entries: [note],
      obligations: [],
      today: local(2026, 3, 8, 12),
    });
    const day = overview.days.get(localDateKey(new Date(note.occurredAt)))!;
    expect(day.state).toBe("nothingDue");
    expect(day.entries).toHaveLength(1);
  });

  it("does not count today's evening reading at 14:00, before it falls due", () => {
    const today = new Date("2026-03-03T14:00:00.000Z");
    const overview = deriveOverview({
      caseRecord: { createdAt: CREATED_AT, noticedOn: "2026-03-02" },
      steps: [TWICE_DAILY],
      entries: [entry("m", "2026-03-03T08:10:00.000Z")],
      obligations: [],
      today,
    });
    const todays = [...overview.days.values()]
      .flatMap((d) => d.due)
      .filter((d) => d.dueAt.startsWith("2026-03-03"));
    expect(todays.map((d) => d.status)).toEqual(["recorded"]); // 20:00 not yet due
  });

  it("marks all, some, none and nothing due", () => {
    const today = new Date("2026-03-05T21:00:00.000Z");
    const entries = [
      entry("1", "2026-03-02T08:01:00.000Z"),
      entry("2", "2026-03-02T20:01:00.000Z"), // Mon: all
      entry("3", "2026-03-03T08:01:00.000Z"), // Tue: some
      // Wed: none
    ];
    const overview = deriveOverview({
      caseRecord: { createdAt: CREATED_AT, noticedOn: "2026-02-27" },
      steps: [TWICE_DAILY],
      entries,
      obligations: [],
      today,
    });
    const stateOn = (utcDay: string) =>
      [...overview.days.values()].find((d) => d.due.some((x) => x.dueAt.startsWith(utcDay)))?.state;
    expect(stateOn("2026-03-02")).toBe("all");
    expect(stateOn("2026-03-03")).toBe("some");
    expect(stateOn("2026-03-04")).toBe("none");
    expect(overview.days.get("2026-02-28")?.state).toBe("nothingDue"); // noticed before the case began
  });
});

describe("the overview agrees with the step tally and materialises nothing (tasks 1.4, 1.5)", () => {
  const CASE: Case = {
    id: "c",
    name: "Feuchtigkeit",
    defectType: "damp_mould",
    roomOrLocation: "Bad",
    noticedOn: "2026-03-02",
    state: "open",
    createdAt: CREATED_AT,
    ruleSetVersion: RULE_SET_VERSION,
    playbookVersion: PLAYBOOK_VERSION,
  };
  const steps = getPinnedPlaybookSteps(CASE)!;
  const today = new Date("2026-04-20T12:00:00.000Z");
  const entries = Array.from({ length: 40 }, (_, i) =>
    entry(`r${i}`, new Date(Date.parse("2026-03-02T08:10:00.000Z") + i * 36 * 3_600_000).toISOString(), {
      playbookStepId: "dm-readings",
    }),
  );
  const obligations = deriveObligations({
    caseRecord: CASE,
    entries,
    existingObligations: [],
    rules: getRules(CASE.ruleSetVersion),
    playbookSteps: steps,
    today,
  });

  it("sums each step's recorded and missed occurrences over all days to its tally", () => {
    const overview = deriveOverview({ caseRecord: CASE, steps, entries, obligations, today });
    for (const step of steps.filter((s) => s.schedule)) {
      const tally = tallyOccurrences(
        deriveStepOccurrences({ step, caseCreatedAt: CASE.createdAt, timeZone: caseTimeZone(CASE), entries, obligations, today }),
      );
      const items = [...overview.days.values()].flatMap((d) => d.due).filter((d) => d.stepId === step.id);
      expect(items.filter((d) => d.status === "recorded")).toHaveLength(tally.recorded);
      expect(items.filter((d) => d.status === "missed")).toHaveLength(tally.gaps);
    }
  });

  it("leaves the obligations it reads unchanged", () => {
    const snapshot = JSON.stringify(obligations);
    deriveOverview({ caseRecord: CASE, steps, entries, obligations, today });
    expect(JSON.stringify(obligations)).toBe(snapshot);
  });
});

describe("paging (tasks 2.1, 2.3)", () => {
  function overviewOver(days: number) {
    const today = local(2026, 6, 15, 12); // a Monday
    const created = new Date(today.getTime() - days * 86_400_000);
    return deriveOverview({
      caseRecord: { createdAt: created.toISOString(), noticedOn: localDateKey(created) },
      steps: [],
      entries: [],
      obligations: [],
      today,
    });
  }

  it("draws five Monday-first weeks with the current week last, for a 3-day and a 90-day case alike", () => {
    for (const days of [3, 90]) {
      const page = overviewPage(overviewOver(days), 0);
      expect(page).toHaveLength(WEEKS_PER_PAGE);
      expect(page.every((w) => w.length === 7)).toBe(true);
      expect(page.every((w) => w[0] && new Date(`${w[0].date}T12:00`).getDay() === 1)).toBe(true);
      expect(page.at(-1)!.some((d) => d.date === "2026-06-15")).toBe(true);
    }
  });

  it("reaches the case's first week and never goes past today", () => {
    const overview = overviewOver(90);
    const pages = overviewPageCount(overview);
    const oldest = overviewPage(overview, pages - 1).flat();
    expect(oldest.some((d) => d.date === overview.firstDay)).toBe(true);
    expect(overviewPage(overview, 0).flat().filter((d) => d.inCase).every((d) => d.date <= "2026-06-15")).toBe(true);
    expect(overviewPage(overview, 0).flat().find((d) => d.date === "2026-06-16")?.inCase).toBe(false);
  });
});
