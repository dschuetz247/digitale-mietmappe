import { deriveStepOccurrences, tallyOccurrences } from "@/lib/rules/occurrences";
import type { PlaybookStep } from "@/lib/rules/schema";
import type { Entry, Obligation } from "@/lib/domain/types";

/** Task 3.1: the per-occurrence derivation and the tally counted over it. */

const CREATED_AT = "2026-01-05T06:00:00.000Z"; // a Monday

const ONCE_DAILY: PlaybookStep = {
  id: "daily",
  label: "Ablesen",
  hint: "Hinweis",
  promptAfterDays: 0,
  schedule: { everyDays: 1, atTimes: ["08:00"] },
  expectedEntryKind: "measurement",
};

function reading(id: string, occurredAt: string, stepId = "daily"): Entry {
  return {
    id,
    caseId: "c",
    kind: "measurement",
    occurredAt,
    recordedAt: occurredAt,
    text: "",
    measurement: { tempC: 19, humidityPct: 70, room: "Bad" },
    attachmentIds: [],
    playbookStepId: stepId,
    deleted: false,
  };
}

describe("deriveStepOccurrences (task 3.1)", () => {
  it("counts three readings on Monday and none on Tuesday as one gap, not zero", () => {
    const entries = [
      reading("m1", "2026-01-05T08:10:00.000Z"),
      reading("m2", "2026-01-05T12:00:00.000Z"),
      reading("m3", "2026-01-05T19:00:00.000Z"),
    ];
    const occurrences = deriveStepOccurrences({
      step: ONCE_DAILY,
      caseCreatedAt: CREATED_AT,
      timeZone: "UTC", // these tests are about matching, not zones
      entries,
      obligations: [],
      today: new Date("2026-01-07T09:00:00.000Z"), // Wednesday, after its 08:00
    });

    expect(occurrences.map((o) => [o.dueAt.slice(0, 10), o.status])).toEqual([
      ["2026-01-05", "recorded"],
      ["2026-01-06", "missed"],
      ["2026-01-07", "current"],
    ]);
    expect(tallyOccurrences(occurrences)).toEqual({ recorded: 1, gaps: 1, expected: 2 });
  });

  it("does not count the current occurrence as a gap before its window closes", () => {
    const occurrences = deriveStepOccurrences({
      step: ONCE_DAILY,
      caseCreatedAt: CREATED_AT,
      timeZone: "UTC", // these tests are about matching, not zones
      entries: [],
      obligations: [],
      today: new Date("2026-01-05T09:00:00.000Z"),
    });
    expect(occurrences.map((o) => o.status)).toEqual(["current"]);
    expect(tallyOccurrences(occurrences).gaps).toBe(0);
  });

  it("fills the occurrence the tenant acted on, even when the reading was taken just before it fell due", () => {
    const early = reading("e1", "2026-01-06T07:58:00.000Z");
    const satisfied: Obligation = {
      id: "c:playbook_step:daily:2026-01-06T08:00:00.000Z",
      caseId: "c",
      kind: "playbook_step",
      playbookStepId: "daily",
      dueAt: "2026-01-06T08:00:00.000Z",
      dueOn: "2026-01-06",
      label: "Ablesen",
      state: "done",
      satisfiedByEntryId: "e1",
      ruleSetVersion: "v",
      createdAt: CREATED_AT,
    };
    const occurrences = deriveStepOccurrences({
      step: ONCE_DAILY,
      caseCreatedAt: CREATED_AT,
      timeZone: "UTC", // these tests are about matching, not zones
      entries: [early],
      obligations: [satisfied],
      today: new Date("2026-01-06T09:00:00.000Z"),
    });
    expect(occurrences.map((o) => o.status)).toEqual(["missed", "recorded"]);
  });

  it("ignores entries carrying another step", () => {
    const occurrences = deriveStepOccurrences({
      step: ONCE_DAILY,
      caseCreatedAt: CREATED_AT,
      timeZone: "UTC", // these tests are about matching, not zones
      entries: [reading("x", "2026-01-05T08:30:00.000Z", "other-step")],
      obligations: [],
      today: new Date("2026-01-06T09:00:00.000Z"),
    });
    expect(tallyOccurrences(occurrences)).toEqual({ recorded: 0, gaps: 1, expected: 1 });
  });

  it("materialises no obligation to produce the tally -- it only reads its inputs", () => {
    const obligations: Obligation[] = [];
    const entries = [reading("m1", "2026-01-05T08:10:00.000Z")];
    const snapshot = JSON.stringify({ obligations, entries });
    deriveStepOccurrences({
      step: ONCE_DAILY,
      caseCreatedAt: CREATED_AT,
      timeZone: "UTC", // these tests are about matching, not zones
      entries,
      obligations,
      today: new Date("2026-02-05T09:00:00.000Z"),
    });
    expect(JSON.stringify({ obligations, entries })).toBe(snapshot);
  });
});
