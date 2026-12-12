import type { PlaybookStep } from "@/lib/rules/schema";
import { deriveStepOccurrences, isRecurring, tallyOccurrences, type Occurrence, type StepTally } from "@/lib/rules/occurrences";
import type { Entry, Obligation } from "./types";
import { DEFAULT_TIME_ZONE } from "@/lib/rules/zoned-time";

/**
 * What the home screen shows (propagate-c71-interface-decisions, tasks
 * 3.2-3.4 and 4.2). The derivation keeps answering what is true; this
 * decides what to show, and nothing else reads it:
 *
 * - A recurring step is one row, not one per occurrence: its current
 *   occurrence (the one that can be acted on), its tally, and its
 *   history. Its elapsed occurrences leave the screen and are counted in
 *   the tally's gaps -- never shown as done.
 * - Every non-recurring obligation (the notification, the reservation,
 *   a follow-up, a one-off step) stays a row of its own, elapsed ones
 *   indefinitely.
 * - Rows are ordered as obligations are: elapsed first, then open by
 *   when the actionable occurrence falls due, then done and dismissed.
 *
 * The case file does not use this; it takes the unfiltered answer.
 */

export type HomeRow =
  | { kind: "obligation"; obligation: Obligation }
  | {
      kind: "step";
      step: PlaybookStep;
      /** The step's current occurrence, as stored -- what "Erledigen" acts on. */
      current: Obligation;
      tally: StepTally;
      history: Occurrence[];
    };

export interface BuildHomeRowsInput {
  obligations: Obligation[];
  steps: PlaybookStep[] | undefined;
  entries: Entry[];
  caseCreatedAt: string;
  /** The case's pinned zone; Berlin when omitted. */
  timeZone?: string;
  today: Date;
}

const RANK: Record<Obligation["state"], number> = { elapsed: 0, open: 1, done: 2, dismissed: 2 };

function rowObligation(row: HomeRow): Obligation {
  return row.kind === "step" ? row.current : row.obligation;
}

export function buildHomeRows(input: BuildHomeRowsInput): HomeRow[] {
  const recurring = new Map(
    (input.steps ?? []).filter(isRecurring).map((step) => [step.id, step]),
  );

  const rows: HomeRow[] = input.obligations
    .filter((o) => !(o.kind === "playbook_step" && o.playbookStepId && recurring.has(o.playbookStepId)))
    .map((obligation) => ({ kind: "obligation", obligation }));

  for (const step of recurring.values()) {
    const stored = input.obligations
      .filter((o) => o.kind === "playbook_step" && o.playbookStepId === step.id)
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    if (stored.length === 0) continue; // not due yet -- nothing to show

    // A dismissed series stops (playbooks/spec.md); its dismissal is
    // what the row shows. Otherwise the latest occurrence is current.
    const current = stored.find((o) => o.state === "dismissed") ?? stored.at(-1)!;
    const history = deriveStepOccurrences({
      step,
      caseCreatedAt: input.caseCreatedAt,
      timeZone: input.timeZone ?? DEFAULT_TIME_ZONE,
      entries: input.entries,
      obligations: input.obligations,
      today: input.today,
    });
    rows.push({ kind: "step", step, current, tally: tallyOccurrences(history), history });
  }

  return rows.sort((a, b) => {
    const oa = rowObligation(a);
    const ob = rowObligation(b);
    const rankDiff = RANK[oa.state] - RANK[ob.state];
    if (rankDiff !== 0) return rankDiff;
    return oa.dueAt.localeCompare(ob.dueAt);
  });
}
