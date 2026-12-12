import type { Case, Entry, Obligation } from "@/lib/domain/types";
import type { PlaybookStep, Rule } from "./schema";
import { caseTimeZone, instantOnDate, localDateOf, sameTimeDaysLater, addCalendarDays } from "./zoned-time";

/**
 * The obligations engine (docs/product-brief.md §7.4,
 * obligations-engine/spec.md): a pure function of (case state,
 * rule-set version, injected today) -> Obligation[]. No model, no
 * heuristic, no randomness, and no wall-clock read inside it -- every
 * date this needs is either derived from the inputs or is `today`,
 * passed in by the caller. Tasks 3.3-3.6 live here; task 3.7 (the five
 * recompute triggers) is in store.ts, which is what actually calls this
 * and persists the result.
 */

export interface DeriveObligationsInput {
  caseRecord: Pick<Case, "id" | "createdAt" | "ruleSetVersion" | "defectType" | "timeZone">;
  entries: Entry[];
  existingObligations: Obligation[];
  rules: Rule[];
  playbookSteps: PlaybookStep[] | undefined;
  today: Date;
}

/**
 * Obligation ids are a pure function of case state, deliberately not a
 * random UUID like Case/Entry/Attachment (the domain model's "All IDs are UUIDv4
 * strings" describes tenant-authored records; an Obligation is derived
 * data). Determinism here isn't cosmetic: "same case state and
 * rule-set version SHALL always produce the same obligations"
 * (obligations-engine/spec.md) fails outright if the derivation calls
 * something random -- caught by a test that ran deriveObligations twice
 * over the same input and got two different ids back.
 */
function obligationId(caseId: string, key: string): string {
  return `${caseId}:${key}`;
}

/**
 * All date arithmetic happens in the case's pinned zone (C80): days are
 * calendar days there, and "N days after" keeps the wall-clock time, so
 * nothing drifts by an hour across a clock change.
 */
function addDays(iso: string, days: number, timeZone: string): Date {
  return sameTimeDaysLater(new Date(iso), days, timeZone);
}

function toDueOn(dueAt: Date, timeZone: string): string {
  return localDateOf(dueAt, timeZone);
}

/**
 * A terminal state (done, dismissed) is a fact recorded by a tenant
 * action elsewhere and is never overwritten by recomputation. An `open`
 * obligation whose due instant has passed becomes `elapsed`
 * (obligations-engine/spec.md: "Elapsed obligations are never hidden").
 */
function carryForwardState(existing: Obligation, dueAt: Date, today: Date): Obligation["state"] {
  if (existing.state === "done" || existing.state === "dismissed") {
    return existing.state;
  }
  return dueAt.getTime() <= today.getTime() ? "elapsed" : "open";
}

function initialState(dueAt: Date, today: Date): Obligation["state"] {
  return dueAt.getTime() <= today.getTime() ? "elapsed" : "open";
}

function deriveNotifyLandlord(
  rule: Extract<Rule, { kind: "notify_landlord" }>,
  input: DeriveObligationsInput,
): Obligation {
  const tz = caseTimeZone(input.caseRecord);
  const dueAt = addDays(input.caseRecord.createdAt, rule.offsetDays, tz);
  const existing = input.existingObligations.find((o) => o.kind === "notify_landlord");

  if (existing) {
    return { ...existing, state: carryForwardState(existing, dueAt, input.today) };
  }
  return {
    id: obligationId(input.caseRecord.id, "notify_landlord"),
    caseId: input.caseRecord.id,
    kind: "notify_landlord",
    dueAt: dueAt.toISOString(),
    dueOn: toDueOn(dueAt, caseTimeZone(input.caseRecord)),
    label: rule.label,
    state: initialState(dueAt, input.today),
    ruleSetVersion: input.caseRecord.ruleSetVersion,
    createdAt: input.today.toISOString(),
  };
}

function deriveDeclareReservation(
  rule: Extract<Rule, { kind: "declare_reservation" }>,
  notifyLandlord: Obligation,
  input: DeriveObligationsInput,
): Obligation | undefined {
  // Trigger: "landlord_notified" -- fires once notify_landlord is done.
  if (notifyLandlord.state !== "done" || !notifyLandlord.satisfiedByEntryId) {
    return undefined;
  }
  const satisfyingEntry = input.entries.find((e) => e.id === notifyLandlord.satisfiedByEntryId);
  if (!satisfyingEntry) {
    // Data inconsistency (the linked entry is gone from the inputs) --
    // rather than guess, don't materialise a wrong date.
    return undefined;
  }

  const tz = caseTimeZone(input.caseRecord);
  const dueAt = addDays(satisfyingEntry.recordedAt, rule.offsetDays, tz);
  const existing = input.existingObligations.find((o) => o.kind === "declare_reservation");

  if (existing) {
    return { ...existing, state: carryForwardState(existing, dueAt, input.today) };
  }
  return {
    id: obligationId(input.caseRecord.id, "declare_reservation"),
    caseId: input.caseRecord.id,
    kind: "declare_reservation",
    dueAt: dueAt.toISOString(),
    dueOn: toDueOn(dueAt, caseTimeZone(input.caseRecord)),
    label: rule.label,
    state: initialState(dueAt, input.today),
    ruleSetVersion: input.caseRecord.ruleSetVersion,
    createdAt: input.today.toISOString(),
  };
}

/**
 * When a step's occurrences fall due, from its authored schedule and
 * the case's creation -- never from when an earlier one was satisfied,
 * so a missed occurrence never postpones a later one. Returns every due
 * instant up to and including `until`, in order; a step without a
 * schedule falls due once, `promptAfterDays` after creation. The one
 * place this arithmetic lives, shared by the derivation below and by
 * the per-occurrence tally (occurrences.ts), so the two cannot disagree
 * about when an occurrence was due.
 *
 * Authored times are wall-clock times in the case's pinned zone, and day
 * 0 is the case's creation date there (C80; playbooks/spec.md).
 */
export function scheduledDueTimes(
  step: PlaybookStep,
  createdAt: string,
  until: Date,
  timeZone: string,
): Date[] {
  const dueTimes: Date[] = [];

  if (!step.schedule) {
    const dueAt = addDays(createdAt, step.promptAfterDays, timeZone);
    if (dueAt.getTime() <= until.getTime()) dueTimes.push(dueAt);
    return dueTimes;
  }

  const times = [...step.schedule.atTimes].sort();
  const firstDay = localDateOf(new Date(createdAt), timeZone);
  let dayOffset = step.promptAfterDays;

  while (true) {
    for (const time of times) {
      const [h, m] = time.split(":").map(Number);
      const dueAt = instantOnDate(addCalendarDays(firstDay, dayOffset), h, m, timeZone);

      if (dueAt.getTime() > until.getTime()) {
        return dueTimes; // nothing due yet at or after this point -- stop
      }
      dueTimes.push(dueAt);
    }
    dayOffset += step.schedule.everyDays;
  }
}

/**
 * Task 3.4 (occurrence generation) + 3.5 (state transitions) for one
 * playbook step. Occurrences are computed from the step's schedule and
 * the case, never from when a previous one was satisfied -- a missed
 * occurrence never postpones a later one. Only occurrences that have
 * actually fallen due (dueAt <= today) are materialised; the most
 * recent such occurrence is `open` (or its carried-forward terminal
 * state), every earlier one is `elapsed` unless already terminal.
 */
function derivePlaybookStepOccurrences(
  step: PlaybookStep,
  input: DeriveObligationsInput,
): Obligation[] {
  const existingForStep = input.existingObligations.filter(
    (o) => o.kind === "playbook_step" && o.playbookStepId === step.id,
  );

  // "Dismissing a recurring step SHALL stop the whole series for that
  // case" (playbooks/spec.md) -- once any occurrence is dismissed, no
  // further occurrences are generated. Existing rows are left as-is.
  if (existingForStep.some((o) => o.state === "dismissed")) {
    return existingForStep;
  }

  const existingByDueAt = new Map(existingForStep.map((o) => [o.dueAt, o]));

  function materialise(dueAt: Date): Obligation {
    const existing = existingByDueAt.get(dueAt.toISOString());
    if (existing) return existing;
    return {
      id: obligationId(input.caseRecord.id, `playbook_step:${step.id}:${dueAt.toISOString()}`),
      caseId: input.caseRecord.id,
      kind: "playbook_step",
      dueAt: dueAt.toISOString(),
      dueOn: toDueOn(dueAt, caseTimeZone(input.caseRecord)),
      label: step.label,
      state: "open", // provisional; states are finalised below
      ruleSetVersion: input.caseRecord.ruleSetVersion,
      playbookStepId: step.id,
      createdAt: input.today.toISOString(),
    };
  }

  const occurrences: Obligation[] = scheduledDueTimes(
    step,
    input.caseRecord.createdAt,
    input.today,
    caseTimeZone(input.caseRecord),
  ).map(
    materialise,
  );

  // Finalise states: every occurrence but the last is superseded, so it
  // becomes (or stays, if already terminal) elapsed; the last is the
  // current one.
  return occurrences.map((o, i) => {
    if (o.state === "done" || o.state === "dismissed") return o;
    const isLast = i === occurrences.length - 1;
    return { ...o, state: isLast ? "open" : "elapsed" };
  });
}

function deriveFollowUp(entry: Entry, input: DeriveObligationsInput): Obligation | undefined {
  if (!entry.followUpOn) return undefined;

  // A follow-up falls due at the start of its date in the case's zone.
  const dueAt = instantOnDate(entry.followUpOn, 0, 0, caseTimeZone(input.caseRecord));
  const existing = input.existingObligations.find(
    (o) => o.kind === "follow_up" && o.sourceEntryId === entry.id,
  );

  if (existing) {
    return { ...existing, state: carryForwardState(existing, dueAt, input.today) };
  }
  return {
    id: obligationId(input.caseRecord.id, `follow_up:${entry.id}`),
    caseId: input.caseRecord.id,
    kind: "follow_up",
    dueAt: dueAt.toISOString(),
    dueOn: toDueOn(dueAt, caseTimeZone(input.caseRecord)),
    label: entry.text,
    state: initialState(dueAt, input.today),
    ruleSetVersion: input.caseRecord.ruleSetVersion,
    sourceEntryId: entry.id,
    createdAt: input.today.toISOString(),
  };
}

export function deriveObligations(input: DeriveObligationsInput): Obligation[] {
  const results: Obligation[] = [];

  for (const rule of input.rules) {
    if (rule.kind === "notify_landlord") {
      results.push(deriveNotifyLandlord(rule, input));
    }
  }

  for (const rule of input.rules) {
    if (rule.kind === "declare_reservation") {
      const notifyLandlord = results.find((o) => o.kind === "notify_landlord");
      if (notifyLandlord) {
        const reservation = deriveDeclareReservation(rule, notifyLandlord, input);
        if (reservation) results.push(reservation);
      }
    }
  }

  if (input.playbookSteps) {
    for (const step of input.playbookSteps) {
      results.push(...derivePlaybookStepOccurrences(step, input));
    }
  }

  for (const entry of input.entries) {
    const followUp = deriveFollowUp(entry, input);
    if (followUp) results.push(followUp);
  }

  return results;
}
