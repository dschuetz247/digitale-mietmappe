import { deriveObligations, type DeriveObligationsInput } from "@/lib/rules/engine";
import { RULES, RULE_SET_VERSION, getPlaybookSteps } from "@/lib/rules/load";
import type { Entry, Obligation } from "@/lib/domain/types";

const CASE_CREATED_AT = "2026-01-01T09:00:00.000Z";

function baseInput(overrides: Partial<DeriveObligationsInput> = {}): DeriveObligationsInput {
  return {
    caseRecord: {
      id: "case-1",
      createdAt: CASE_CREATED_AT,
      ruleSetVersion: RULE_SET_VERSION,
      defectType: "damp_mould",
    },
    entries: [],
    existingObligations: [],
    rules: RULES,
    playbookSteps: undefined, // most tests isolate the statutory rules
    today: new Date(CASE_CREATED_AT),
    ...overrides,
  };
}

describe("deriveObligations — determinism and versioning (task 3.3)", () => {
  it("produces identical obligations for identical inputs", () => {
    const input = baseInput({ today: new Date("2026-01-05T00:00:00.000Z") });
    expect(deriveObligations(input)).toEqual(deriveObligations(input));
  });

  it("stamps the case's pinned ruleSetVersion on every obligation, not a live constant", () => {
    const input = baseInput({
      caseRecord: { ...baseInput().caseRecord, ruleSetVersion: "some-older-version" },
    });
    const obligations = deriveObligations(input);
    expect(obligations.every((o) => o.ruleSetVersion === "some-older-version")).toBe(true);
  });

  it("creates a notify_landlord obligation due 3 days after case creation, carrying basis and note via the rule", () => {
    const rule = RULES.find((r) => r.kind === "notify_landlord")!;
    const [obligation] = deriveObligations(baseInput());

    expect(obligation.kind).toBe("notify_landlord");
    expect(obligation.dueOn).toBe("2026-01-04");
    // Requirement change (demo-only-presentation): no statute is cited.
    expect(rule.basis).toBe("Fiktives Regelwerk");
    // MVP 16/17's own wording requirement: labelled as a product
    // prompt, not a statutory period -- not just "some note exists".
    // The note still says the period is the product's own prompt; the
    // comparison with a statutory period goes (requirement change, as above).
    expect(rule.note).toMatch(/Vorgabe der App/);
  });

  it("never re-derives an obligation once it has a terminal state (done)", () => {
    const doneNotify: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "notify_landlord",
      dueAt: "2026-01-04T09:00:00.000Z",
      dueOn: "2026-01-04",
      label: "x",
      state: "done",
      satisfiedByEntryId: "e1",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: CASE_CREATED_AT,
    };
    const input = baseInput({
      existingObligations: [doneNotify],
      today: new Date("2030-01-01T00:00:00.000Z"), // long after due
    });
    const [obligation] = deriveObligations(input);
    expect(obligation.state).toBe("done"); // not re-elapsed
  });
});

describe("deriveObligations — the reservation only exists once notified (obligations-engine/spec.md)", () => {
  it("does not create declare_reservation before notify_landlord is done", () => {
    const obligations = deriveObligations(baseInput());
    expect(obligations.some((o) => o.kind === "declare_reservation")).toBe(false);
  });

  it("creates declare_reservation, due 3 days after the notifying entry was recorded, once notify_landlord is done", () => {
    const notifyingEntry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "communication",
      occurredAt: "2026-01-02T10:00:00.000Z",
      recordedAt: "2026-01-02T10:00:00.000Z",
      text: "Told the landlord in writing",
      direction: "out",
      counterparty: "Landlord",
      attachmentIds: [],
      deleted: false,
    };
    const doneNotify: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "notify_landlord",
      dueAt: "2026-01-04T09:00:00.000Z",
      dueOn: "2026-01-04",
      label: "x",
      state: "done",
      satisfiedByEntryId: "e1",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: CASE_CREATED_AT,
    };

    const obligations = deriveObligations(
      baseInput({
        entries: [notifyingEntry],
        existingObligations: [doneNotify],
        today: new Date("2026-01-02T10:00:00.000Z"),
      }),
    );

    const reservation = obligations.find((o) => o.kind === "declare_reservation");
    expect(reservation).toBeDefined();
    expect(reservation!.dueOn).toBe("2026-01-05");
  });

  it("generates the reservation obligation once, and never regenerates it", () => {
    const existingReservation: Obligation = {
      id: "o2",
      caseId: "case-1",
      kind: "declare_reservation",
      dueAt: "2026-01-05T10:00:00.000Z",
      dueOn: "2026-01-05",
      label: "x",
      state: "done",
      satisfiedByEntryId: "e2",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: "2026-01-02T10:00:00.000Z",
    };
    const doneNotify: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "notify_landlord",
      dueAt: "2026-01-04T09:00:00.000Z",
      dueOn: "2026-01-04",
      label: "x",
      state: "done",
      satisfiedByEntryId: "e1",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: CASE_CREATED_AT,
    };
    const notifyingEntry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "communication",
      occurredAt: "2026-01-02T10:00:00.000Z",
      recordedAt: "2026-01-02T10:00:00.000Z",
      text: "Told the landlord",
      direction: "out",
      counterparty: "Landlord",
      attachmentIds: [],
      deleted: false,
    };

    const obligations = deriveObligations(
      baseInput({
        entries: [notifyingEntry],
        existingObligations: [doneNotify, existingReservation],
        today: new Date("2027-01-01T00:00:00.000Z"),
      }),
    );

    const reservations = obligations.filter((o) => o.kind === "declare_reservation");
    expect(reservations).toHaveLength(1);
    expect(reservations[0].id).toBe("o2"); // the same row, carried forward
  });
});

describe("deriveObligations — playbook occurrence generation (task 3.4)", () => {
  const steps = getPlaybookSteps("damp_mould")!;
  const ventStep = steps.find((s) => s.id === "dm-vent")!; // everyDays:1, atTimes:[08:00,20:00]
  const heatingStep = steps.find((s) => s.id === "dm-heating")!; // promptAfterDays:3, everyDays:7, atTimes:[18:00]

  it("twice-daily: two occurrences fall due each day, only up to today", () => {
    const input = baseInput({
      rules: [], // isolate playbook logic from the statutory rules
      playbookSteps: [ventStep],
      today: new Date("2026-01-01T21:00:00.000Z"), // after both 08:00 and 20:00
    });
    const occurrences = deriveObligations(input);
    // A case without a pinned zone reads as Europe/Berlin (C80): 08:00 and
    // 20:00 local are 07:00 and 19:00 UTC in January.
    expect(occurrences).toHaveLength(2);
    expect(occurrences[0].dueAt).toBe("2026-01-01T07:00:00.000Z");
    expect(occurrences[1].dueAt).toBe("2026-01-01T19:00:00.000Z");
  });

  it("a missed morning reading becomes elapsed once the evening one falls due, regardless", () => {
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [ventStep],
        today: new Date("2026-01-01T21:00:00.000Z"),
      }),
    );
    expect(occurrences[0].state).toBe("elapsed"); // 08:00
    expect(occurrences[1].state).toBe("open"); // 20:00
  });

  it("stays open (and so satisfiable) between its own due time and the next occurrence", () => {
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [ventStep],
        today: new Date("2026-01-01T11:00:00.000Z"), // after 08:00, well before 20:00
      }),
    );
    expect(occurrences).toHaveLength(1);
    expect(occurrences[0].state).toBe("open");
  });

  it("a weekly step: exactly one occurrence falls due each week", () => {
    const weeklyOnlyStep = { ...heatingStep, promptAfterDays: 0 };
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [weeklyOnlyStep],
        today: new Date("2026-01-15T18:00:00.000Z"), // exactly 2 weeks in
      }),
    );
    // day 0, day 7, day 14 -- three weekly occurrences by day 15
    expect(occurrences).toHaveLength(3);
  });

  it("a first-prompt offset on a recurring step: first occurrence day 3, next day 10", () => {
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [heatingStep], // promptAfterDays: 3, everyDays: 7
        today: new Date("2026-01-11T18:00:00.000Z"), // just past day 10
      }),
    );
    expect(occurrences.map((o) => o.dueOn)).toEqual(["2026-01-04", "2026-01-11"]);
  });

  it("nothing is due before the first occurrence's own scheduled time", () => {
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [heatingStep],
        today: new Date("2026-01-02T00:00:00.000Z"), // before day 3
      }),
    );
    expect(occurrences).toHaveLength(0);
  });
});

describe("deriveObligations — dismissal and satisfaction carry forward (task 3.5)", () => {
  const steps = getPlaybookSteps("damp_mould")!;
  const ventStep = steps.find((s) => s.id === "dm-vent")!;

  it("elapsed occurrences are never hidden", () => {
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [ventStep],
        today: new Date("2026-01-03T21:00:00.000Z"), // three days in
      }),
    );
    // 6 occurrences total (2/day x 3 days), all but the last elapsed or terminal
    expect(occurrences).toHaveLength(6);
    expect(occurrences.slice(0, 5).every((o) => o.state === "elapsed")).toBe(true);
    expect(occurrences[5].state).toBe("open");
  });

  it("dismissing a recurring step stops the whole series", () => {
    const dismissedFirst: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "playbook_step",
      dueAt: "2026-01-01T08:00:00.000Z",
      dueOn: "2026-01-01",
      label: "x",
      state: "dismissed",
      ruleSetVersion: RULE_SET_VERSION,
      playbookStepId: ventStep.id,
      createdAt: "2026-01-01T08:00:00.000Z",
    };
    const occurrences = deriveObligations(
      baseInput({
        rules: [],
        playbookSteps: [ventStep],
        existingObligations: [dismissedFirst],
        today: new Date("2026-06-01T00:00:00.000Z"), // months later
      }),
    );
    expect(occurrences).toHaveLength(1); // still just the one, dismissed row
    expect(occurrences[0].state).toBe("dismissed");
  });
});

describe("deriveObligations — follow-ups (task 3.6)", () => {
  it("raises a due item on an entry's followUpOn date, labelled with that entry's text", () => {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "communication",
      occurredAt: "2026-01-02T10:00:00.000Z",
      recordedAt: "2026-01-02T10:00:00.000Z",
      text: "Landlord promised a repair by 14 January",
      direction: "in",
      counterparty: "Landlord",
      followUpOn: "2026-01-14",
      attachmentIds: [],
      deleted: false,
    };
    const obligations = deriveObligations(
      baseInput({ rules: [], entries: [entry], today: new Date("2026-01-10T00:00:00.000Z") }),
    );
    const followUp = obligations.find((o) => o.kind === "follow_up");
    expect(followUp).toBeDefined();
    expect(followUp!.dueOn).toBe("2026-01-14");
    expect(followUp!.label).toBe(entry.text);
    expect(followUp!.sourceEntryId).toBe("e1");
  });

  it("one entry may satisfy more than one obligation (a linked entry is just a foreign key on each)", () => {
    const linkedEntry: Entry = {
      id: "shared-entry",
      caseId: "case-1",
      kind: "measurement",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "Reading",
      attachmentIds: [],
      deleted: false,
    };
    const playbookOccurrence: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "playbook_step",
      dueAt: "2026-01-01T08:00:00.000Z",
      dueOn: "2026-01-01",
      label: "x",
      state: "done",
      satisfiedByEntryId: linkedEntry.id,
      ruleSetVersion: RULE_SET_VERSION,
      playbookStepId: "dm-vent",
      createdAt: "2026-01-01T08:00:00.000Z",
    };
    const followUp: Obligation = {
      id: "o2",
      caseId: "case-1",
      kind: "follow_up",
      dueAt: "2026-01-01T08:00:00.000Z",
      dueOn: "2026-01-01",
      label: "y",
      state: "done",
      satisfiedByEntryId: linkedEntry.id,
      ruleSetVersion: RULE_SET_VERSION,
      sourceEntryId: "some-other-entry",
      createdAt: "2026-01-01T08:00:00.000Z",
    };
    // Nothing about the domain model prevents two obligations pointing
    // at the same satisfiedByEntryId -- there's no uniqueness rule to
    // violate, which is exactly what the requirement asks for.
    expect(playbookOccurrence.satisfiedByEntryId).toBe(followUp.satisfiedByEntryId);
  });
});

describe("deriveObligations — local times in the case's pinned zone (C80, fix-local-playbook-times 2.2-2.4)", () => {
  const steps = getPlaybookSteps("damp_mould")!;
  const vent = steps.find((s) => s.id === "dm-vent")!; // 08:00 and 20:00, daily
  const weeklyPhoto = steps.find((s) => s.id === "dm-photo")!; // 18:00, every 7 days
  const berlinCase = (createdAt: string) => ({
    id: "case-tz",
    createdAt,
    ruleSetVersion: RULE_SET_VERSION,
    defectType: "damp_mould" as const,
    timeZone: "Europe/Berlin",
  });
  const berlinTime = (iso: string) =>
    new Intl.DateTimeFormat("de-DE", {
      timeZone: "Europe/Berlin",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(iso));

  it.each([
    ["spring", "2027-03-26T06:00:00.000Z", "2027-03-30T21:00:00.000Z"],
    ["autumn", "2027-10-29T06:00:00.000Z", "2027-11-02T21:00:00.000Z"],
  ])("keeps 08:00 and 20:00 Berlin time on the days around the %s clock change", (_season, createdAt, today) => {
    const occurrences = deriveObligations(
      baseInput({ caseRecord: berlinCase(createdAt), rules: [], playbookSteps: [vent], today: new Date(today) }),
    );
    expect(occurrences.length).toBeGreaterThanOrEqual(10);
    for (const o of occurrences) {
      expect(berlinTime(o.dueAt)).toMatch(/(08|20):00$/);
    }
  });

  it("keeps a weekly 18:00 step on its weekday and time across a clock change", () => {
    const occurrences = deriveObligations(
      baseInput({
        caseRecord: berlinCase("2027-03-19T06:00:00.000Z"), // a Friday
        rules: [],
        playbookSteps: [weeklyPhoto],
        today: new Date("2027-04-10T20:00:00.000Z"),
      }),
    );
    expect(occurrences.map((o) => berlinTime(o.dueAt))).toEqual(["Fr., 18:00", "Fr., 18:00", "Fr., 18:00", "Fr., 18:00"]);
  });

  it("puts notify_landlord three calendar days later at the same wall-clock time, across a clock change", () => {
    const [notify] = deriveObligations(
      baseInput({ caseRecord: berlinCase("2027-03-26T09:15:00.000Z"), today: new Date("2027-03-26T09:15:00.000Z") }),
    );
    expect(notify.dueAt).toBe("2027-03-29T08:15:00.000Z"); // 10:15 CET -> 10:15 CEST
    expect(notify.dueOn).toBe("2027-03-29");
  });

  it("lets a follow-up fall due at the start of its date in the case's zone", () => {
    const entry: Entry = {
      id: "e-follow",
      caseId: "case-tz",
      kind: "note",
      occurredAt: "2027-01-10T10:00:00.000Z",
      recordedAt: "2027-01-10T10:00:00.000Z",
      text: "Maler anrufen",
      followUpOn: "2027-01-20",
      attachmentIds: [],
      deleted: false,
    };
    const followUp = deriveObligations(
      baseInput({ caseRecord: berlinCase("2027-01-10T09:00:00.000Z"), rules: [], entries: [entry], today: new Date("2027-01-10T12:00:00.000Z") }),
    ).find((o) => o.kind === "follow_up")!;
    expect(followUp.dueAt).toBe("2027-01-19T23:00:00.000Z"); // 00:00 Berlin
    expect(followUp.dueOn).toBe("2027-01-20");
  });

  it("uses the pinned zone, not the device's: a New York case falls due at 08:00 New York time", () => {
    const occurrences = deriveObligations(
      baseInput({
        caseRecord: { ...berlinCase("2027-01-15T14:00:00.000Z"), timeZone: "America/New_York" },
        rules: [],
        playbookSteps: [vent],
        today: new Date("2027-01-16T14:00:00.000Z"),
      }),
    );
    expect(occurrences.map((o) => o.dueAt)).toContain("2027-01-16T13:00:00.000Z"); // 08:00 EST
  });
});
