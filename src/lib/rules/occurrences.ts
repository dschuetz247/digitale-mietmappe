import type { Entry, Obligation } from "@/lib/domain/types";
import { scheduledDueTimes } from "./engine";
import type { PlaybookStep } from "./schema";

/**
 * The per-occurrence derivation (propagate-c71-interface-decisions,
 * task 3.1; design.md "The series tally is derived, not materialised,
 * and counted per occurrence"). Every occurrence of a recurring step
 * from its schedule up to the injected `today`, each marked recorded,
 * missed or current. The step tally, the step's history on the home
 * screen and the gaps in the case file are all read from this one
 * list, so they cannot disagree.
 *
 * A pure function: it reads the schedule, the entries and the stored
 * obligations, and writes nothing -- no obligation is created to
 * produce it.
 *
 * Each occurrence has a window, from its due time until the next
 * occurrence of the same step falls due (the moment `playbooks` makes
 * it elapsed). An entry carrying the step fills at most one occurrence:
 * - first, the occurrence it was recorded for -- the stored occurrence
 *   it satisfied, when the tenant acted on a due item;
 * - otherwise the first unfilled occurrence whose window holds its
 *   `occurredAt`.
 * Surplus entries in one window fill nothing else, so three readings on
 * Monday never cancel a missed Tuesday.
 */

export type OccurrenceStatus = "recorded" | "missed" | "current";

export interface Occurrence {
  stepId: string;
  dueAt: string; // ISO instant
  /** When the next occurrence falls due; undefined for the current one. */
  windowEndsAt: string | undefined;
  status: OccurrenceStatus;
  /** The entry that filled it, if any. */
  entryId: string | undefined;
}

export interface StepTally {
  /** Occurrences filled by an entry. */
  recorded: number;
  /** Occurrences whose window closed unfilled -- gaps, never counted as done. */
  gaps: number;
  /** recorded + gaps: every occurrence that is settled, one way or the other. */
  expected: number;
}

export interface DeriveOccurrencesInput {
  step: PlaybookStep;
  caseCreatedAt: string;
  /** The case's pinned zone (caseTimeZone); the schedule is read in it. */
  timeZone: string;
  entries: Entry[];
  obligations: Obligation[];
  today: Date;
}

export function isRecurring(step: PlaybookStep): boolean {
  return step.schedule !== undefined;
}

export function deriveStepOccurrences(input: DeriveOccurrencesInput): Occurrence[] {
  const dueTimes = scheduledDueTimes(input.step, input.caseCreatedAt, input.today, input.timeZone);
  const occurrences: Occurrence[] = dueTimes.map((dueAt, i) => {
    const next = dueTimes[i + 1];
    return {
      stepId: input.step.id,
      dueAt: dueAt.toISOString(),
      windowEndsAt: next?.toISOString(),
      status: next ? "missed" : "current",
      entryId: undefined,
    };
  });
  const byDueAt = new Map(occurrences.map((o) => [o.dueAt, o]));

  const stepEntries = input.entries
    .filter((e) => e.playbookStepId === input.step.id)
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  const unplaced: Entry[] = [];

  // The occurrence an entry was recorded for, where the tenant acted on it.
  for (const entry of stepEntries) {
    const satisfied = input.obligations.find(
      (o) => o.kind === "playbook_step" && o.playbookStepId === input.step.id && o.satisfiedByEntryId === entry.id,
    );
    const occurrence = satisfied ? byDueAt.get(satisfied.dueAt) : undefined;
    if (occurrence && !occurrence.entryId) {
      occurrence.entryId = entry.id;
    } else {
      unplaced.push(entry);
    }
  }

  // Otherwise the first unfilled occurrence whose window holds occurredAt.
  for (const entry of unplaced) {
    const at = new Date(entry.occurredAt).getTime();
    const occurrence = occurrences.find(
      (o) =>
        !o.entryId &&
        new Date(o.dueAt).getTime() <= at &&
        (o.windowEndsAt === undefined || at < new Date(o.windowEndsAt).getTime()),
    );
    if (occurrence) occurrence.entryId = entry.id;
  }

  for (const occurrence of occurrences) {
    if (occurrence.entryId) occurrence.status = "recorded";
  }
  return occurrences;
}

/** Recorded and gaps are counted separately and never merged. */
export function tallyOccurrences(occurrences: Occurrence[]): StepTally {
  const recorded = occurrences.filter((o) => o.status === "recorded").length;
  const gaps = occurrences.filter((o) => o.status === "missed").length;
  return { recorded, gaps, expected: recorded + gaps };
}
