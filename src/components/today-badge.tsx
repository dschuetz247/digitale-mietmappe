"use client";

import { useSyncExternalStore } from "react";
import { de } from "@/lib/strings/de";
import { localDateKey } from "@/lib/domain/overview";
import { formatDayLong } from "@/lib/strings/format";

const CHECK_EVERY_MS = 60_000;

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, CHECK_EVERY_MS);
  return () => clearInterval(id);
}

const getDayKey = () => localDateKey(new Date());
const getServerDayKey = () => null; // the server never guesses a day or a time zone

/**
 * Today's date on the dashboard, read from the device's clock. The snapshot
 * is the day key, so it re-renders only when the day changes (at midnight,
 * without a reload).
 */
export function TodayBadge() {
  const dayKey = useSyncExternalStore(subscribe, getDayKey, getServerDayKey);
  if (!dayKey) return null;

  return (
    <p className="glass-solid text-muted-foreground self-start rounded-full px-3 py-1 text-sm tabular-nums">
      {de.home.today}: <time dateTime={dayKey}>{formatDayLong(dayKey)}</time>
    </p>
  );
}
