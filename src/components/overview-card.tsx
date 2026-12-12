"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listAttachmentsForEntry, listEntriesForCase, listObligationsForCase } from "@/lib/domain/store";
import {
  deriveOverview,
  localDateKey,
  overviewPage,
  overviewPageCount,
  type DayInfo,
  type DayState,
  type Overview,
} from "@/lib/domain/overview";
import { typeOf } from "@/lib/domain/entry-types";
import { getPinnedPlaybookSteps } from "@/lib/rules/load";
import type { Attachment, Case, Entry } from "@/lib/domain/types";
import { de } from "@/lib/strings/de";
import { useAppMode } from "@/components/app-mode";
import { formatDayLong, formatDayShort, formatTime } from "@/lib/strings/format";
import { attachmentPresentation } from "@/lib/attachments/presentation";

/**
 * The overview of days at the top of the home screen (case-overview/
 * spec.md). One square per device-local day, five Monday-first weeks per
 * page, the current week last; older weeks by swiping or by buttons.
 * The card is the same size however long the case has run. Tapping a day
 * opens a read-only sheet of that day; its date is kept in the URL
 * (`?day=`), so the browser's back from an entry returns to the sheet.
 */

const t = de.overview;

const SYMBOL: Record<DayState, string> = { all: "✓", some: "◐", none: "✗", nothingDue: "" };

// The due items' colours as tinted glass with an edge (status-colours-and-
// density): all recorded is the done green, partly the gap amber, nothing
// recorded the missed red -- the only one that glows. The symbol carries the
// state as well (case-overview/spec.md).
const SQUARE: Record<DayState, string> = {
  all: "border-status-done/60 bg-status-done/18 text-status-done",
  some: "border-status-gap/60 bg-status-gap/18 text-status-gap",
  none: "border-status-missed/60 bg-status-missed/18 text-status-missed glow-elapsed",
  nothingDue: "border-white/10 bg-white/[0.03] text-muted-foreground",
};

const SWIPE_THRESHOLD_PX = 50;

function openingWords(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  return trimmed.length > 60 ? `${trimmed.slice(0, 60)}…` : trimmed;
}

export function OverviewCard({ caseRecord }: { caseRecord: Case }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openDay = searchParams.get("day");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [page, setPage] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listEntriesForCase(caseRecord.id), listObligationsForCase(caseRecord.id)]).then(
      ([entries, obligations]) => {
        if (cancelled) return;
        setOverview(
          deriveOverview({
            caseRecord,
            steps: getPinnedPlaybookSteps(caseRecord),
            entries,
            obligations,
            today: new Date(),
          }),
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [caseRecord]);

  if (!overview) return null;

  const pageCount = overviewPageCount(overview);
  const weeks = overviewPage(overview, page); // only the visible page is built
  const older = () => setPage((p) => Math.min(p + 1, pageCount - 1));
  const newer = () => setPage((p) => Math.max(p - 1, 0));
  const sheetDay = openDay ? overview.days.get(openDay) : undefined;

  return (
    // px-3 and 3 px gaps: seven 40 px squares fit the card at a 360 px viewport.
    <Card className="flex flex-col gap-3 px-3">
      <h2 className="px-1 text-lg font-semibold">{t.heading}</h2>

      <div
        className="flex flex-col gap-1"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (dx > SWIPE_THRESHOLD_PX) older(); // swipe right: back in time
          else if (dx < -SWIPE_THRESHOLD_PX) newer();
        }}
      >
        <div className="grid grid-cols-[repeat(7,2.5rem)] justify-center gap-[3px]" aria-hidden="true">
          {t.weekdays.map((w) => (
            <span key={w} className="text-muted-foreground text-center text-xs">
              {w}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0].date} className="grid grid-cols-[repeat(7,2.5rem)] justify-center gap-[3px]">
            {week.map((day) => (
              <DaySquare
                key={day.date}
                day={day}
                onOpen={() => router.push(`${pathname}?day=${day.date}`, { scroll: false })}
              />
            ))}
          </div>
        ))}
      </div>

      <p className="text-muted-foreground px-1 text-xs">{t.legend}</p>

      {pageCount > 1 && (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={older} disabled={page >= pageCount - 1}>
            {t.olderWeeks}
          </Button>
          <Button variant="outline" size="sm" onClick={newer} disabled={page === 0}>
            {t.newerWeeks}
          </Button>
        </div>
      )}

      {sheetDay && (
        // Portalled to the body: a glass card's backdrop blur would otherwise
        // become the containing block of the sheet's fixed scrim.
        createPortal(
          <DaySheet day={sheetDay} onClose={() => router.replace(pathname, { scroll: false })} />,
          document.body,
        )
      )}
    </Card>
  );
}

export function DaySquare({ day, onOpen }: { day: DayInfo; onOpen: () => void }) {
  const today = localDateKey(new Date()); // drawn only on the client, after the overview loads
  const label = formatDayShort(day.date);
  if (!day.inCase) {
    return (
      <span
        role="img"
        aria-label={t.outside(label)}
        className="border-border/40 size-10 rounded-[0.8rem] border border-dashed"
      />
    );
  }
  return (
    <button
      type="button"
      aria-label={t.dayName(label, day.recorded, day.due.length, day.entries.length)}
      onClick={onOpen}
      className={`relative flex size-10 items-center justify-center rounded-[0.8rem] border text-base font-bold ${SQUARE[day.state]} ${day.date === today ? "outline-2 outline-offset-2 outline-accent" : ""}`}
    >
      <span aria-hidden="true">{SYMBOL[day.state]}</span>
      {day.entries.length > 0 && (
        <span aria-hidden="true" className="absolute top-1 right-1 size-1.5 rounded-full bg-current" />
      )}
    </button>
  );
}

/**
 * The read-only sheet of one day: what fell due, marked recorded or not,
 * and the entries made, each opening read-only. Nothing here records,
 * satisfies, dismisses or edits -- a missed day only shows (C78).
 */
function DaySheet({ day, onClose }: { day: DayInfo; onClose: () => void }) {
  const [attachments, setAttachments] = useState<Record<string, Attachment[]>>({});
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    let cancelled = false;
    Promise.all(
      day.entries.map(async (e) => [e.id, await listAttachmentsForEntry(e.id)] as const),
    ).then((pairs) => {
      if (!cancelled) setAttachments(Object.fromEntries(pairs));
    });
    return () => {
      cancelled = true;
    };
  }, [day]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-sheet-heading"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="glass motion-sheet-up flex max-h-[85vh] w-full max-w-sm flex-col gap-4 overflow-y-auto rounded-t-3xl border-b-0 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div aria-hidden="true" className="bg-muted-foreground/40 mx-auto -mt-2 h-1 w-10 rounded-full" />
        <div className="flex items-center justify-between gap-2">
          <h2 id="day-sheet-heading" className="text-lg font-bold">
            {formatDayLong(day.date)}
          </h2>
          <Button ref={closeRef} variant="outline" size="sm" onClick={onClose}>
            {t.sheetClose}
          </Button>
        </div>

        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">{t.sheetDue}</h3>
          {day.due.length === 0 ? (
            <p className="text-muted-foreground">{t.sheetNone}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {day.due.map((d) => {
                const time = formatTime(d.dueAt);
                const text =
                  d.status === "recorded"
                    ? t.dueRecorded(time, d.label)
                    : d.status === "missed"
                      ? t.dueMissed(time, d.label)
                      : t.dueOpen(time, d.label);
                return (
                  <li key={`${d.stepId ?? "once"}-${d.dueAt}`} className={d.status === "missed" ? "font-semibold" : undefined}>
                    {text}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">{t.sheetEntries}</h3>
          {day.entries.length === 0 ? (
            <p className="text-muted-foreground">{t.sheetNone}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {day.entries.map((entry) => (
                <li key={entry.id}>
                  <EntryLink entry={entry} attachments={attachments[entry.id] ?? []} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function EntryLink({ entry, attachments }: { entry: Entry; attachments: Attachment[] }) {
  const { routes } = useAppMode();
  const photo = attachments.find((a) => attachmentPresentation(a.mimeType) === "image");
  return (
    <Link
      href={routes.entry(entry.id)}
      className="glass-solid flex min-h-11 items-center gap-3 rounded-2xl p-2 underline-offset-2 hover:underline"
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- an inline data: URI, not an optimisable asset
        <img
          src={`data:${photo.mimeType};base64,${photo.data}`}
          alt=""
          className="size-12 shrink-0 rounded-xl object-cover"
        />
      )}
      <span>
        {t.entryItem(
          formatTime(entry.occurredAt),
          // photo-room: "Foto · Schlafzimmer"; an older photo has no room.
          entry.kind === "attachment" && entry.room
            ? t.typeInRoom(de.entryForm.types[typeOf(entry)], entry.room)
            : de.entryForm.types[typeOf(entry)],
          openingWords(entry.text),
        )}
      </span>
    </Link>
  );
}
