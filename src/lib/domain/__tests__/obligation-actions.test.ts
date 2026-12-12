import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { getDb } from "@/lib/domain/db";
import {
  InvariantViolationError,
  addEntry,
  createCase,
  dismissObligation,
  listObligationsForCase,
  recomputeObligations,
  satisfyObligation,
} from "@/lib/domain/store";

const db = getDb();

const VALID_CASE = {
  name: "Damp",
  defectType: "damp_mould" as const,
  roomOrLocation: "bathroom",
  noticedOn: "2026-01-01",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

/**
 * Midnight UTC `days` before today, and a case noticed and created then.
 * addEntry and satisfyObligation recompute against the real clock, so a
 * case pinned to a fixed date makes every run walk all the days from then
 * to now -- a test that grows slower each day until it times out. Dates
 * relative to today keep each recompute to the few days the test needs.
 */
function daysAgo(days: number, hoursUtc = 0): Date {
  const d = new Date();
  d.setUTCHours(hoursUtc, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}
const caseNoticedOn = (at: Date) => ({ ...VALID_CASE, noticedOn: at.toISOString().slice(0, 10) });

describe("satisfyObligation (task 8.2's negative case)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  it("refuses to satisfy an obligation with an entry that doesn't exist -- 'ticked with nothing behind it'", async () => {
    const c = await createCase(VALID_CASE);
    const [notifyLandlord] = await listObligationsForCase(c.id);

    await expect(satisfyObligation(notifyLandlord.id, "does-not-exist")).rejects.toThrow(
      InvariantViolationError,
    );
    const after = (await listObligationsForCase(c.id)).find((o) => o.id === notifyLandlord.id);
    expect(after?.state).not.toBe("done");
  });

  it("refuses to satisfy an already-superseded recurring playbook occurrence", async () => {
    const created = daysAgo(2);
    const c = await createCase(caseNoticedOn(created), created);
    // Two days of the twice-daily dm-vent step -- the first occurrence
    // is now superseded by later ones.
    await recomputeObligations(c.id, daysAgo(1, 9));
    const ventOccurrences = (await listObligationsForCase(c.id))
      .filter((o) => o.playbookStepId === "dm-vent")
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    const elapsedOne = ventOccurrences[0];
    expect(elapsedOne.state).toBe("elapsed");

    const entry = await addEntry({
      caseId: c.id,
      kind: "ventilation",
      occurredAt: daysAgo(1, 9).toISOString(),
      text: "late",
      ventilation: { room: "bedroom", durationMin: 10 },
      attachmentIds: [],
    });

    await expect(satisfyObligation(elapsedOne.id, entry.id)).rejects.toThrow(
      InvariantViolationError,
    );
  });

  it("still allows satisfying a non-recurring obligation after it has elapsed", async () => {
    // A 9-day recompute materialises ~40 occurrences across the bundled
    // playbook's steps; fake-indexeddb's per-row overhead adds up to
    // more than Jest's default 5s here even though nothing is actually
    // slow in the engine itself (it's pure in-memory computation).
    const created = daysAgo(9);
    const c = await createCase(caseNoticedOn(created), created);
    // notify_landlord is due day 3; recompute well past that so it elapses.
    await recomputeObligations(c.id, daysAgo(0));
    const [notifyLandlord] = (await listObligationsForCase(c.id)).filter(
      (o) => o.kind === "notify_landlord",
    );
    expect(notifyLandlord.state).toBe("elapsed");

    const entry = await addEntry({
      caseId: c.id,
      kind: "communication",
      occurredAt: daysAgo(0).toISOString(),
      text: "Told the landlord, late",
      direction: "out",
      counterparty: "Landlord",
      attachmentIds: [],
    });

    const satisfied = await satisfyObligation(notifyLandlord.id, entry.id);
    expect(satisfied.state).toBe("done");
  }, 20000);
});

describe("Edge case: two obligations satisfied by one entry", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  it("permits satisfying two different obligations with the same entry, and links both", async () => {
    const created = daysAgo(0);
    const c = await createCase(caseNoticedOn(created), created);
    const initialObligations = await listObligationsForCase(c.id);
    const [first, second] = initialObligations.filter((o) => o.state === "open");
    expect(first.id).not.toBe(second.id); // two distinct obligations really are open at once

    const entry = await addEntry({
      caseId: c.id,
      kind: "note",
      occurredAt: created.toISOString(),
      text: "One entry covering both",
      attachmentIds: [],
    });

    const satisfiedFirst = await satisfyObligation(first.id, entry.id);
    const satisfiedSecond = await satisfyObligation(second.id, entry.id);

    expect(satisfiedFirst.state).toBe("done");
    expect(satisfiedSecond.state).toBe("done");
    expect(satisfiedFirst.satisfiedByEntryId).toBe(entry.id);
    expect(satisfiedSecond.satisfiedByEntryId).toBe(entry.id);
  }, 20000); // same fake-indexeddb per-row overhead noted above, not a slow engine
});

describe("dismissObligation (task 8.2)", () => {
  beforeEach(async () => {
    await db.cases.clear();
    await db.entries.clear();
    await db.attachments.clear();
    await db.obligations.clear();
  });

  it("requires a reason", async () => {
    const c = await createCase(VALID_CASE);
    const [notifyLandlord] = await listObligationsForCase(c.id);

    await expect(dismissObligation(notifyLandlord.id, "")).rejects.toThrow(
      InvariantViolationError,
    );
    await expect(dismissObligation(notifyLandlord.id, "   ")).rejects.toThrow(
      InvariantViolationError,
    );
  });

  it("records the reason", async () => {
    const c = await createCase(VALID_CASE);
    const [notifyLandlord] = await listObligationsForCase(c.id);

    const dismissed = await dismissObligation(notifyLandlord.id, "Landlord already knew verbally");
    expect(dismissed.state).toBe("dismissed");
    expect(dismissed.dismissedReason).toBe("Landlord already knew verbally");
  });
});
