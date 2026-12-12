import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import {
  addEntry,
  createCase,
  dismissObligation,
  listObligationsForCase,
  recomputeObligations,
  satisfyObligation,
} from "@/lib/domain/store";

const db = getDb();

/**
 * Integration test for task 3.7: the five recompute triggers. "Case
 * file opened" and "app start" have no screen to hang an event on yet
 * (sections 8-9), so they're exercised the way this layer actually
 * sees them -- a direct recomputeObligations call, which is the entire
 * content of both triggers from here.
 */
describe("recomputation triggers (task 3.7)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.obligations.clear();
  });

  it("trigger 1 -- case created: a notify_landlord obligation exists immediately", async () => {
    const c = await createCase({
      name: "Damp",
      defectType: "damp_mould",
      roomOrLocation: "bathroom",
      noticedOn: "2026-01-01",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
    });

    const obligations = await listObligationsForCase(c.id);
    expect(obligations.some((o) => o.kind === "notify_landlord")).toBe(true);
  });

  it("trigger 2 -- entry added: a followUpOn date raises a follow_up obligation without a separate recompute call", async () => {
    const c = await createCase({
      name: "Damp",
      defectType: "damp_mould",
      roomOrLocation: "bathroom",
      noticedOn: "2026-01-01",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
    });

    await addEntry({
      caseId: c.id,
      kind: "communication",
      occurredAt: new Date().toISOString(),
      text: "Landlord promised a repair by 30 June 2030",
      direction: "in",
      counterparty: "Landlord",
      followUpOn: "2030-06-30",
      attachmentIds: [],
    });

    const obligations = await listObligationsForCase(c.id);
    const followUp = obligations.find((o) => o.kind === "follow_up");
    expect(followUp).toBeDefined();
    expect(followUp!.dueOn).toBe("2030-06-30");
  });

  it("trigger 3 -- obligation satisfied: satisfying notify_landlord materialises declare_reservation", async () => {
    const c = await createCase({
      name: "Damp",
      defectType: "damp_mould",
      roomOrLocation: "bathroom",
      noticedOn: "2026-01-01",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
    });

    const notifyEntry = await addEntry({
      caseId: c.id,
      kind: "communication",
      occurredAt: new Date().toISOString(),
      text: "Told the landlord in writing",
      direction: "out",
      counterparty: "Landlord",
      attachmentIds: [],
    });

    const [notifyObligation] = (await listObligationsForCase(c.id)).filter(
      (o) => o.kind === "notify_landlord",
    );
    expect((await listObligationsForCase(c.id)).some((o) => o.kind === "declare_reservation")).toBe(
      false,
    );

    await satisfyObligation(notifyObligation.id, notifyEntry.id);

    const afterward = await listObligationsForCase(c.id);
    expect(afterward.find((o) => o.id === notifyObligation.id)?.state).toBe("done");
    expect(afterward.some((o) => o.kind === "declare_reservation")).toBe(true);
  });

  it("trigger 4 -- case file opened (simulated): a fortnight-old case shows what fell due meanwhile as elapsed", async () => {
    const c = await createCase(
      {
        name: "Damp",
        defectType: "damp_mould",
        roomOrLocation: "bathroom",
        noticedOn: "2026-01-01",
        ruleSetVersion: RULE_SET_VERSION,
        playbookVersion: PLAYBOOK_VERSION,
      },
      new Date("2026-01-01T00:00:00.000Z"),
    );

    // "Opening the file a fortnight later" is exactly this call, with
    // today set to two weeks after the case was created.
    const twoWeeksLater = new Date("2026-01-15T12:00:00.000Z");
    const obligations = await recomputeObligations(c.id, twoWeeksLater);

    const notifyLandlord = obligations.find((o) => o.kind === "notify_landlord");
    expect(notifyLandlord?.state).toBe("elapsed"); // due day 3, still open in the DB otherwise
    // The daily ventilation/reading steps recur -- opening two weeks in
    // should show many elapsed occurrences and exactly one open one.
    const ventOccurrences = obligations.filter((o) => o.playbookStepId === "dm-vent");
    expect(ventOccurrences.length).toBeGreaterThan(1);
    expect(ventOccurrences.filter((o) => o.state === "elapsed").length).toBe(
      ventOccurrences.length - 1,
    );
    expect(ventOccurrences.at(-1)?.state).toBe("open");
  });

  it("trigger 5 -- app start (simulated): recomputing again with the same today is idempotent", async () => {
    const c = await createCase({
      name: "Damp",
      defectType: "damp_mould",
      roomOrLocation: "bathroom",
      noticedOn: "2026-01-01",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
    });

    const today = new Date();
    const first = await recomputeObligations(c.id, today);
    const second = await recomputeObligations(c.id, today);

    expect(second).toEqual(first);
  });

  it("dismissing a recurring occurrence stops the series, and it stays visible rather than disappearing", async () => {
    const c = await createCase(
      {
        name: "Damp",
        defectType: "damp_mould",
        roomOrLocation: "bathroom",
        noticedOn: "2026-01-01",
        ruleSetVersion: RULE_SET_VERSION,
        playbookVersion: PLAYBOOK_VERSION,
      },
      new Date("2026-01-01T09:00:00.000Z"),
    );

    const [current] = (await listObligationsForCase(c.id)).filter(
      (o) => o.playbookStepId === "dm-vent" && o.state === "open",
    );
    await dismissObligation(
      current.id,
      "Trocknet inzwischen selbstständig ab",
      new Date("2026-06-01T00:00:00.000Z"),
    );

    const afterward = (await listObligationsForCase(c.id)).filter(
      (o) => o.playbookStepId === "dm-vent",
    );
    expect(afterward.some((o) => o.id === current.id && o.state === "dismissed")).toBe(true);
    // The series stopped: no occurrence past the dismissed one exists,
    // even though "today" is now months later.
    expect(afterward).toHaveLength(afterward.filter((o) => o.state !== "open").length);
  });
});
