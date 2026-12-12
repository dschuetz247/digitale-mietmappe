import type { PlaybookStep } from "@/lib/rules/schema";
import { deriveStepOccurrences, isRecurring } from "@/lib/rules/occurrences";
import type { Entry, Obligation } from "./types";
import { caseTimeZone } from "@/lib/rules/zoned-time";

/**
 * The overview of days (add-overview-heatmap; case-overview/spec.md).
 * Groups what was due and what was recorded by device-local calendar
 * day. Recurring steps come from the same per-occurrence derivation as
 * the step tally, so summing a step's days reproduces its tally; one-off
 * obligations count by their stored state. A pure function: it reads
 * and writes nothing, and no obligation is created to draw it.
 */

export type DueStatus = "recorded" | "missed" | "open";

export interface DueItem {
  /** Set for a recurring step's occurrence; undefined for a one-off obligation. */
  stepId: string | undefined;
  label: string;
  dueAt: string;
  status: DueStatus;
}

export type DayState = "all" | "some" | "none" | "nothingDue";

export interface DayInfo {
  date: string; // YYYY-MM-DD, device-local
  inCase: boolean;
  due: DueItem[];
  entries: Entry[];
  recorded: number;
  state: DayState;
}

export interface DeriveOverviewInput {
  caseRecord: { createdAt: string; noticedOn: string; timeZone?: string };
  steps: PlaybookStep[] | undefined;
  entries: Entry[];
  obligations: Obligation[];
  today: Date;
}

export interface Overview {
  /** First and last day of the case, device-local. */
  firstDay: string;
  lastDay: string;
  /** Every day of the case, keyed by date. */
  days: Map<string, DayInfo>;
}

/** The device-local calendar date of an instant, as YYYY-MM-DD. */
export function localDateKey(at: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

/** Midnight of a YYYY-MM-DD, device-local. */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysToKey(key: string, days: number): string {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return localDateKey(d);
}

function dayState(due: DueItem[], recorded: number): DayState {
  if (due.length === 0) return "nothingDue";
  if (recorded === due.length) return "all";
  if (recorded === 0) return "none";
  return "some";
}

export function deriveOverview(input: DeriveOverviewInput): Overview {
  const recurring = (input.steps ?? []).filter(isRecurring);
  const recurringIds = new Set(recurring.map((s) => s.id));
  const due: DueItem[] = [];

  for (const step of recurring) {
    for (const o of deriveStepOccurrences({
      step,
      caseCreatedAt: input.caseRecord.createdAt,
      timeZone: caseTimeZone(input.caseRecord),
      entries: input.entries,
      obligations: input.obligations,
      today: input.today,
    })) {
      due.push({
        stepId: step.id,
        label: step.label,
        dueAt: o.dueAt,
        status: o.status === "recorded" ? "recorded" : o.status === "missed" ? "missed" : "open",
      });
    }
  }

  // One-off obligations by stored state; a recurring step's stored rows
  // are already represented by its occurrences above.
  for (const o of input.obligations) {
    if (o.kind === "playbook_step" && o.playbookStepId && recurringIds.has(o.playbookStepId)) continue;
    if (o.state === "dismissed") continue;
    if (new Date(o.dueAt).getTime() > input.today.getTime()) continue; // not yet due
    due.push({
      stepId: undefined,
      label: o.label,
      dueAt: o.dueAt,
      status: o.state === "done" ? "recorded" : o.state === "elapsed" ? "missed" : "open",
    });
  }

  const lastDay = localDateKey(input.today);
  const candidates = [
    localDateKey(new Date(input.caseRecord.createdAt)),
    input.caseRecord.noticedOn,
    ...input.entries.map((e) => localDateKey(new Date(e.occurredAt))),
  ].filter((k) => k <= lastDay);
  const firstDay = candidates.sort()[0] ?? lastDay;

  const days = new Map<string, DayInfo>();
  for (let key = firstDay; key <= lastDay; key = addDaysToKey(key, 1)) {
    days.set(key, { date: key, inCase: true, due: [], entries: [], recorded: 0, state: "nothingDue" });
  }
  for (const item of due) {
    days.get(localDateKey(new Date(item.dueAt)))?.due.push(item);
  }
  for (const entry of input.entries) {
    days.get(localDateKey(new Date(entry.occurredAt)))?.entries.push(entry);
  }
  for (const day of days.values()) {
    day.due.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    day.entries.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    day.recorded = day.due.filter((d) => d.status === "recorded").length;
    day.state = dayState(day.due, day.recorded);
  }

  return { firstDay, lastDay, days };
}

/**
 * The weeks on one page of the overview: five Monday-first weeks, the
 * page's last week holding `lastDay` on page 0, older pages further
 * back. Days outside the case are returned with `inCase: false`.
 */
export const WEEKS_PER_PAGE = 5;

export function overviewPage(overview: Overview, page: number): DayInfo[][] {
  const last = fromDateKey(overview.lastDay);
  const mondayOffset = (last.getDay() + 6) % 7; // 0 when last is a Monday
  const lastWeekMonday = addDaysToKey(overview.lastDay, -mondayOffset);
  const firstMonday = addDaysToKey(lastWeekMonday, -7 * (WEEKS_PER_PAGE * (page + 1) - 1));

  const weeks: DayInfo[][] = [];
  for (let w = 0; w < WEEKS_PER_PAGE; w++) {
    const week: DayInfo[] = [];
    for (let d = 0; d < 7; d++) {
      const key = addDaysToKey(firstMonday, w * 7 + d);
      week.push(
        overview.days.get(key) ?? {
          date: key,
          inCase: false,
          due: [],
          entries: [],
          recorded: 0,
          state: "nothingDue",
        },
      );
    }
    weeks.push(week);
  }
  return weeks;
}

/** How many pages reach back to the case's first day. */
export function overviewPageCount(overview: Overview): number {
  const mondayOf = (key: string) => addDaysToKey(key, -((fromDateKey(key).getDay() + 6) % 7));
  const from = fromDateKey(mondayOf(overview.firstDay));
  const to = fromDateKey(mondayOf(overview.lastDay));
  // Rounded, since a week spanning a daylight-saving change is not exactly 7 × 24 h.
  const weeks = Math.round((to.getTime() - from.getTime()) / (7 * 86_400_000)) + 1;
  return Math.max(1, Math.ceil(weeks / WEEKS_PER_PAGE));
}
