/**
 * German number, date and time conventions (interface-language/spec.md):
 * decimal comma, `TT.MM.JJJJ`, 24-hour clock. Used by the interface and
 * by the case file's rendered body; the machine-readable block keeps
 * ISO 8601 and never passes through here.
 *
 * Dates and times are shown in the device's local time zone, the same
 * one the tenant entered them in.
 */

import { localDateKey } from "@/lib/domain/overview";

const DATE = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const TIME = new Intl.DateTimeFormat("de-DE", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const NUMBER = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

/** `22.09.2026` -- from an ISO instant, or a date-only `YYYY-MM-DD`. */
export function formatDate(iso: string): string {
  // A date-only value is a calendar date, not an instant: read it as
  // local midnight so it never shifts a day in a zone west of UTC.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return DATE.format(date);
}

/** `08:05` */
export function formatTime(iso: string): string {
  return TIME.format(new Date(iso));
}

/** `22.09.2026, 08:05` */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** `18,5` */
export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

const WEEKDAY_SHORT = new Intl.DateTimeFormat("de-DE", { weekday: "short" });
const WEEKDAY_LONG = new Intl.DateTimeFormat("de-DE", { weekday: "long" });

/** `Mo 22.09.` -- a square's date in the overview. From a YYYY-MM-DD. */
export function formatDayShort(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);
  const weekday = WEEKDAY_SHORT.format(date).replace(".", "");
  return `${weekday} ${formatDate(dateKey).slice(0, 6)}`;
}

/** `Montag, 22.09.2026` -- a day sheet's heading. From a YYYY-MM-DD. */
export function formatDayLong(dateKey: string): string {
  return `${WEEKDAY_LONG.format(new Date(`${dateKey}T00:00:00`))}, ${formatDate(dateKey)}`;
}

/** `Donnerstag, 01.10.2026` -- today's date, in the device's local day. */
export function formatToday(now: Date): string {
  return formatDayLong(localDateKey(now));
}
