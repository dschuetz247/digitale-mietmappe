import type { Case } from "@/lib/domain/types";

/**
 * Wall-clock time in a case's pinned time zone (C80; playbooks/spec.md:
 * "Local means the case's pinned time zone"). The engine is a pure
 * function, so the zone is handed to it on the case record and every
 * conversion here is explicit about it -- nothing reads the device's
 * current zone. Built on the platform's Intl time-zone data; no library.
 */

/** The zone every case created before C80 was made in. */
export const DEFAULT_TIME_ZONE = "Europe/Berlin";

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** The zone a case's schedule is read in: its pinned zone, or Berlin. */
export function caseTimeZone(caseRecord: Pick<Case, "timeZone">): string {
  const tz = caseRecord.timeZone;
  return tz && isValidTimeZone(tz) ? tz : DEFAULT_TIME_ZONE;
}

/** The device's zone, for pinning on a case at creation. */
export function deviceTimeZone(): string {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return tz && isValidTimeZone(tz) ? tz : DEFAULT_TIME_ZONE;
}

interface WallTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/** The wall-clock reading of an instant in a zone. */
export function wallTimeOf(instant: Date, timeZone: string): WallTime & { second: number } {
  const parts = Object.fromEntries(
    formatterFor(timeZone)
      .formatToParts(instant)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, Number(p.value)]),
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

/** How far the zone's clock is ahead of UTC at an instant, in ms. */
function offsetAt(instant: Date, timeZone: string): number {
  const w = wallTimeOf(instant, timeZone);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/**
 * The instant at which a zone's clock reads the given wall time. Read the
 * time as if it were UTC, subtract the zone's offset there, and correct
 * once more with the offset at the result -- which settles the hours
 * around a clock change. A time that does not exist (inside the
 * spring-forward gap) moves forward by the length of the gap.
 */
export function instantAt(wall: WallTime, timeZone: string): Date {
  const guess = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute);
  const first = guess - offsetAt(new Date(guess), timeZone);
  const second = guess - offsetAt(new Date(first), timeZone);
  return new Date(second);
}

/** `YYYY-MM-DD` of an instant in a zone. */
export function localDateOf(instant: Date, timeZone: string): string {
  const w = wallTimeOf(instant, timeZone);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${w.year}-${pad(w.month)}-${pad(w.day)}`;
}

/** A `YYYY-MM-DD` date moved by whole calendar days. */
export function addCalendarDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d + days));
  return moved.toISOString().slice(0, 10);
}

/** The instant at a wall-clock time on a `YYYY-MM-DD` date in a zone. */
export function instantOnDate(date: string, hour: number, minute: number, timeZone: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return instantAt({ year, month, day, hour, minute }, timeZone);
}

/**
 * The same wall-clock time a number of calendar days later, in a zone --
 * "three days after creation" never drifts by an hour across a clock change.
 */
export function sameTimeDaysLater(instant: Date, days: number, timeZone: string): Date {
  const w = wallTimeOf(instant, timeZone);
  const date = addCalendarDays(localDateOf(instant, timeZone), days);
  const moved = instantOnDate(date, w.hour, w.minute, timeZone);
  return new Date(moved.getTime() + w.second * 1000 + (instant.getTime() % 1000));
}
