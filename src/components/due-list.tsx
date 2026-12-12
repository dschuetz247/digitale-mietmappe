"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { dismissObligation, listEntriesForCase, listObligationsForCase } from "@/lib/domain/store";
import { buildHomeRows, type HomeRow } from "@/lib/domain/home-rows";
import { getObligationRuleInfo } from "@/lib/rules/obligation-display";
import { getPinnedPlaybookSteps } from "@/lib/rules/load";
import { caseTimeZone } from "@/lib/rules/zoned-time";
import type { Occurrence } from "@/lib/rules/occurrences";
import type { Case, Obligation } from "@/lib/domain/types";
import { de } from "@/lib/strings/de";
import { useAppMode } from "@/components/app-mode";
import { describeError } from "@/lib/strings/describe-error";
import { formatDate, formatDateTime } from "@/lib/strings/format";

/**
 * "Show everything due in one place" (task 8.1, revised by C71): elapsed,
 * then open by when the actionable occurrence falls due, then done. A
 * recurring step is one row carrying its current occurrence, its hint
 * and its tally, with the occurrences behind a disclosure; its elapsed
 * occurrences are counted as gaps there, not listed as rows
 * (home-rows.ts). The rule's basis and note stay one tap away. Task 8.2:
 * dismissal is offered only for playbook steps and always requires a
 * reason.
 *
 * Every row is a card that starts closed, showing only what is due
 * (home-and-attachment-ui-polish). The hint and the controls that act on
 * a row are in the open card, hint first: it need not be read on every
 * glance at the list, but it is in front of the tenant every time they
 * decide to act (playbooks/spec.md).
 */

const t = de.dueList;

async function loadRows(caseRecord: Case): Promise<HomeRow[]> {
  const [obligations, entries] = await Promise.all([
    listObligationsForCase(caseRecord.id),
    listEntriesForCase(caseRecord.id),
  ]);
  return buildHomeRows({
    obligations,
    entries,
    steps: getPinnedPlaybookSteps(caseRecord),
    caseCreatedAt: caseRecord.createdAt,
    timeZone: caseTimeZone(caseRecord),
    today: new Date(),
  });
}

export function DueList({ caseRecord }: { caseRecord: Case }) {
  const router = useRouter();
  const { routes } = useAppMode();
  const [rows, setRows] = useState<HomeRow[] | null>(null);
  // Held here only, never stored: every showing of the home screen
  // starts with every card closed (playbooks/spec.md).
  const [openCards, setOpenCards] = useState<Set<string>>(() => new Set());
  const [historyStepId, setHistoryStepId] = useState<string | null>(null);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadRows(caseRecord).then((r) => {
      if (!cancelled) setRows(r);
    });
    return () => {
      cancelled = true;
    };
  }, [caseRecord]);

  async function handleDismiss(id: string) {
    setError(null);
    try {
      await dismissObligation(id, reason);
      setDismissingId(null);
      setReason("");
      setRows(await loadRows(caseRecord));
    } catch (err) {
      setError(describeError(err, t.dismissFailed));
    }
  }

  if (rows === null) return null;
  if (rows.length === 0) {
    return <p className="text-muted-foreground text-sm">{t.nothingDue}</p>;
  }

  function actions(o: Obligation) {
    const isActionable = o.state === "open" || o.state === "elapsed";
    if (!isActionable) return null;
    return (
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => router.push(`${routes.newEntry}?obligationId=${o.id}`)}>
          {t.act}
        </Button>
        {o.kind === "playbook_step" && (
          <Button size="sm" variant="outline" onClick={() => setDismissingId(o.id)}>
            {t.notApplicable}
          </Button>
        )}
      </div>
    );
  }

  function dismissPanel(o: Obligation) {
    if (dismissingId !== o.id) return null;
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={`reason-${o.id}`}>{t.dismissReasonLabel}</label>
        <Input id={`reason-${o.id}`} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex gap-2">
          <Button size="sm" disabled={!reason.trim()} onClick={() => handleDismiss(o.id)}>
            {de.common.confirm}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setDismissingId(null);
              setReason("");
            }}
          >
            {de.common.cancel}
          </Button>
        </div>
      </div>
    );
  }

  // Shown whenever the card is open (status-colours-and-density): opening
  // the card is the request obligations-engine/spec.md asks for. 12 px small
  // print under the card's heading (visual-design/spec.md).
  function ruleDetails(o: Obligation) {
    const info = getObligationRuleInfo(o, caseRecord);
    return (
      <div className="text-muted-foreground flex flex-col gap-0.5 text-xs leading-relaxed">
        <p>{t.ruleSetVersion(o.ruleSetVersion)}</p>
        {info.basis && <p>{t.basis(info.basis)}</p>}
        {info.note && <p>{t.note(info.note)}</p>}
        {o.dismissedReason && <p>{t.dismissedReason(o.dismissedReason)}</p>}
      </div>
    );
  }

  // Closing a card closes what was open inside it, so reopening it never
  // shows a half-typed dismissal reason from before (design D4).
  function toggleCard(cardId: string, o: Obligation) {
    const next = new Set(openCards);
    if (next.delete(cardId)) {
      if (historyStepId === cardId) setHistoryStepId(null);
      if (dismissingId === o.id) {
        setDismissingId(null);
        setReason("");
      }
    } else {
      next.add(cardId);
    }
    setOpenCards(next);
  }

  function cardHeader(cardId: string, o: Obligation, summary: ReactNode) {
    const open = openCards.has(cardId);
    return (
      <button
        type="button"
        className="flex min-h-11 w-full items-start justify-between gap-2 text-left"
        aria-expanded={open}
        aria-controls={`card-${cardId}`}
        onClick={() => toggleCard(cardId, o)}
      >
        <span className="flex flex-col gap-2">{summary}</span>
        <span className="sr-only">{open ? t.cardClose : t.cardOpen}</span>
        <ChevronDown
          aria-hidden="true"
          className={`glass-solid mt-0.5 size-7 shrink-0 rounded-full p-1 motion-safe:transition-transform motion-safe:duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => {
        if (row.kind === "obligation") {
          const o = row.obligation;
          const hint = getObligationRuleInfo(o, caseRecord).hint;
          return (
            <Card key={o.id} className="relative flex flex-col gap-2 overflow-hidden pl-6">
              <StateEdge state={o.state} />
              {cardHeader(
                o.id,
                o,
                <>
                  <span className="font-heading text-lg leading-snug font-semibold">{o.label}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge variant={o.state}>{t.states[o.state]}</Badge>
                    <span className="text-muted-foreground tabular-nums">{t.dueOn(formatDate(o.dueAt))}</span>
                  </span>
                </>,
              )}
              {openCards.has(o.id) && (
                <div id={`card-${o.id}`} className="flex flex-col gap-2">
                  {hint && <p className="text-xs leading-relaxed">{hint}</p>}
                  {actions(o)}
                  {ruleDetails(o)}
                  {dismissPanel(o)}
                </div>
              )}
            </Card>
          );
        }

        const o = row.current;
        const cardId = row.step.id;
        const showingHistory = historyStepId === cardId;
        return (
          <Card key={cardId} className="relative flex flex-col gap-2 overflow-hidden pl-6">
            <StateEdge state={o.state} />
            {cardHeader(
              cardId,
              o,
              <>
                <span className="font-heading text-lg leading-snug font-semibold">{row.step.label}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant={o.state}>{t.states[o.state]}</Badge>
                  <span className="text-muted-foreground tabular-nums">{t.dueOn(formatDateTime(o.dueAt))}</span>
                </span>
                <span>
                  <Badge variant={row.tally.gaps > 0 ? "gap" : "done"}>
                    {t.tally(row.tally.recorded, row.tally.expected, row.tally.gaps)}
                  </Badge>
                </span>
              </>,
            )}
            {openCards.has(cardId) && (
              <div id={`card-${cardId}`} className="flex flex-col gap-2">
                <p className="text-xs leading-relaxed">{row.step.hint}</p>
                {actions(o)}
                <button
                  type="button"
                  className="text-muted-foreground min-h-6 text-left text-sm underline"
                  aria-expanded={showingHistory}
                  onClick={() => setHistoryStepId(showingHistory ? null : cardId)}
                >
                  {showingHistory ? t.historyHide : t.historyShow}
                </button>
                {showingHistory && <OccurrenceHistory occurrences={row.history} />}
                {ruleDetails(o)}
                {dismissPanel(o)}
              </div>
            )}
          </Card>
        );
      })}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

/** Task 3.3: every occurrence, newest first, gaps marked as not recorded. */
function OccurrenceHistory({ occurrences }: { occurrences: Occurrence[] }) {
  const newestFirst = [...occurrences].reverse();
  return (
    <ul className="glass-solid flex max-h-60 flex-col gap-1 overflow-y-auto rounded-2xl p-3 text-sm tabular-nums">
      {newestFirst.map((o) => {
        const when = formatDateTime(o.dueAt);
        const text =
          o.status === "missed"
            ? t.occurrenceMissed(when)
            : o.status === "current"
              ? t.occurrenceCurrentOpen(when)
              : o.windowEndsAt
                ? t.occurrenceRecorded(when)
                : t.occurrenceCurrentRecorded(when);
        return (
          <li key={o.dueAt} className={o.status === "missed" ? "font-semibold" : undefined}>
            {text}
          </li>
        );
      })}
    </ul>
  );
}

const EDGE: Record<Obligation["state"], string> = {
  elapsed: "bg-status-elapsed glow-elapsed",
  open: "bg-status-open/70",
  done: "bg-status-done/70",
  dismissed: "bg-muted-foreground/40",
};

/**
 * A card's state, repeated as a coloured edge (aurora-glass-redesign). It
 * only reinforces the badge's word, so it is hidden from assistive
 * technology; elapsed alone glows.
 */
function StateEdge({ state }: { state: Obligation["state"] }) {
  return <span aria-hidden="true" className={`absolute inset-y-3 left-2 w-1 rounded-full ${EDGE[state]}`} />;
}
