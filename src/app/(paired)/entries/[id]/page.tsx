"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NonEvidentialNotice } from "@/components/non-evidential-notice";
import { getEntry, listAttachmentsForEntry, listEntriesForCase } from "@/lib/domain/store";
import { getCorrectionLinks, type CorrectionLinks } from "@/lib/domain/corrections";
import { recordedLateByDays } from "@/lib/domain/entry-display";
import { typeOf } from "@/lib/domain/entry-types";
import type { Attachment, Entry } from "@/lib/domain/types";
import { de } from "@/lib/strings/de";
import { useAppMode } from "@/components/app-mode";
import { formatDate, formatDateTime, formatNumber } from "@/lib/strings/format";
import { attachmentPresentation, downloadHref } from "@/lib/attachments/presentation";

/**
 * One entry, read-only (case-overview/spec.md, C78): reached from a day
 * in the overview or from a correction link, and nowhere else. It shows
 * what the case file shows for the entry -- both timestamps, the late
 * marker, the text, values, attachments with their notice, correction
 * links both ways -- by the same rules, and offers nothing that changes
 * anything: no edit, no next or previous, no list.
 */

const t = de.entryView;
const f = de.caseFile;

interface Loaded {
  entry: Entry;
  links: CorrectionLinks;
  attachments: Attachment[];
}

export default function EntryViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { routes } = useAppMode();
  const [loaded, setLoaded] = useState<Loaded | null | "missing">(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entry = await getEntry(id);
      if (!entry) {
        if (!cancelled) setLoaded("missing");
        return;
      }
      const [all, attachments] = await Promise.all([
        listEntriesForCase(entry.caseId),
        listAttachmentsForEntry(entry.id),
      ]);
      if (!cancelled) setLoaded({ entry, links: getCorrectionLinks(entry, all), attachments });
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const back = (
    <Button variant="outline" onClick={() => router.back()} className="self-start">
      {t.back}
    </Button>
  );

  if (loaded === null) return null;
  if (loaded === "missing") {
    return (
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
        {back}
        <p>{t.notFound}</p>
      </main>
    );
  }

  const { entry, links, attachments } = loaded;
  const lateDays = recordedLateByDays(entry);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
      {back}
      <Card className="flex flex-col gap-3">
        <h1 className="text-gradient text-2xl font-bold">{de.entryForm.types[typeOf(entry)]}</h1>
        <div className="text-muted-foreground flex flex-col gap-1 tabular-nums">
          <p>{t.occurredAt(formatDateTime(entry.occurredAt))}</p>
          <p>{t.recordedAt(formatDateTime(entry.recordedAt))}</p>
          {lateDays !== undefined && <p className="text-status-gap font-semibold">{f.recordedLater(lateDays)}</p>}
        </div>

        {entry.text && <p className="whitespace-pre-wrap">{entry.text}</p>}

        {entry.measurement && (
          <p>
            {f.measurement(
              entry.measurement.room,
              formatNumber(entry.measurement.tempC),
              formatNumber(entry.measurement.humidityPct),
            )}
          </p>
        )}
        {entry.ventilation && <p>{f.ventilation(entry.ventilation.room, entry.ventilation.durationMin)}</p>}
        {entry.kind === "attachment" && entry.room && <p>{f.photoRoom(entry.room)}</p>}
        {entry.kind === "communication" && (
          <p>
            {entry.direction === "in"
              ? f.incomingFrom(entry.counterparty ?? "")
              : f.outgoingTo(entry.counterparty ?? "")}
          </p>
        )}
        {entry.followUpOn && <p>{f.followUp(formatDate(entry.followUpOn))}</p>}

        {links.corrects && (
          <Link className="underline" href={routes.entry(links.corrects.id)}>
            {t.corrects(formatDateTime(links.corrects.occurredAt))}
          </Link>
        )}
        {links.correctedBy.map((c) => (
          <Link key={c.id} className="underline" href={routes.entry(c.id)}>
            {t.correctedBy(formatDateTime(c.occurredAt))}
          </Link>
        ))}

        {attachments.length > 0 && (
          <div className="flex flex-col gap-2">
            <NonEvidentialNotice />
            {/* As in the case file: only an image is shown as content here;
                a PDF, an email or anything else is a download
                (export-backup/spec.md, presentation.ts). */}
            {attachments.map((a) =>
              attachmentPresentation(a.mimeType) === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- an inline data: URI, not an optimisable asset
                <img
                  key={a.id}
                  src={`data:${a.mimeType};base64,${a.data}`}
                  alt={t.photoAlt}
                  className="w-full rounded-2xl ring-1 ring-white/10"
                />
              ) : (
                <a
                  key={a.id}
                  className="underline"
                  href={downloadHref(a.data)}
                  download={a.originalFileName ?? f.fileFallbackName}
                >
                  {f.openFile(a.originalFileName ?? f.fileFallbackName)}
                </a>
              ),
            )}
          </div>
        )}
      </Card>
    </main>
  );
}
