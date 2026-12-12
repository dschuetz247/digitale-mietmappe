import { attachmentPresentation, downloadHref } from "@/lib/attachments/presentation";
import { getCorrectionLinks } from "@/lib/domain/corrections";
import { typeOf } from "@/lib/domain/entry-types";
import { recordedLateByDays } from "@/lib/domain/entry-display";
import { sortObligationsForDisplay } from "@/lib/domain/obligation-ordering";
import type { Attachment, Case, Entry, Obligation } from "@/lib/domain/types";
import { getObligationRuleInfo } from "@/lib/rules/obligation-display";
import { getPinnedPlaybookSteps, isPlaybookVersionBundled } from "@/lib/rules/load";
import { deriveStepOccurrences, isRecurring, tallyOccurrences } from "@/lib/rules/occurrences";
import { caseTimeZone } from "@/lib/rules/zoned-time";
import { de } from "@/lib/strings/de";
import { formatDate, formatDateTime, formatNumber } from "@/lib/strings/format";
import { CASE_FILE_FORMAT, CASE_FILE_FORMAT_VERSION, type CaseFileBundle } from "./types";

/**
 * The case file writer (task 9.1): one self-contained HTML document,
 * no network requests and no JavaScript required to read it -- no
 * <script> that runs (the machine-readable block is
 * type="application/json", which browsers parse as inert data, never
 * execute), no external stylesheet or font, every attachment inlined
 * as a data: URI.
 *
 * The rendered body is German with German conventions -- it is read by
 * an adviser -- and takes its words from the string resource. The
 * machine-readable block keeps ISO 8601 and the stored field names,
 * because the application reads it back (interface-language/spec.md).
 */

const t = de.caseFile;

export interface RenderCaseFileInput {
  case: Case;
  entries: Entry[];
  attachments: Attachment[];
  obligations: Obligation[];
  /** When the file is written -- up to when occurrences and gaps are counted. */
  today?: Date;
  /** Exported from the demo: watermarked throughout and flagged in the block (C75). */
  demo?: boolean;
}

export function slugifyCaseName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "") // strip diacritics
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "fall"
  );
}

/** Named after the name the application shows (export-backup/spec.md, demo-only-presentation). */
export function caseFileName(caseRecord: Case, savedOn: Date, demo = false): string {
  const date = savedOn.toISOString().slice(0, 10);
  return `${demo ? "demo-" : ""}digitale-miet-akte-${slugifyCaseName(caseRecord.name)}-${date}.html`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderNotices(caseRecord: Case, demo: boolean): string {
  // The three notices export-backup/spec.md's own scenario names:
  // the metadata notice, the not-verifiable statement, and the
  // no-assurances statement (task 9.1's "all three notices"). A
  // fourth, conditional one carries the edge case table's (docs/product-brief.md §7.8) clock-skew flag into the
  // file itself -- the adviser reading it needs the same warning the
  // home screen shows, since they're reading the same timestamps.
  const clockNotice = caseRecord.clockInconsistent ? `<p>${t.noticeClock}</p>` : "";
  return `
    <section class="notices">
      ${demo ? `<p class="demo-notice">${t.demoNotice}</p>` : ""}
      <p>${t.noticeMetadata}</p>
      <p>${t.noticeNotVerifiable}</p>
      <p>${t.noticeNoAssurances}</p>
      ${clockNotice}
    </section>`;
}

// Only an image or a PDF is ever shown as content; anything else is a
// download link (export-backup/spec.md, presentation.ts).
function renderAttachment(attachment: Attachment): string {
  const presentation = attachmentPresentation(attachment.mimeType);
  if (presentation === "image") {
    const src = escapeHtml(`data:${attachment.mimeType};base64,${attachment.data}`);
    return `<img src="${src}" alt="${escapeHtml(attachment.originalFileName ?? t.photoAlt)}" class="attachment-image">`;
  }
  const label = escapeHtml(attachment.originalFileName ?? t.fileFallbackName);
  const download = `<p><a href="${escapeHtml(downloadHref(attachment.data))}" download="${label}">${t.openFile(label)}</a></p>`;
  if (presentation === "pdf") {
    const src = escapeHtml(`data:application/pdf;base64,${attachment.data}`);
    return `<embed src="${src}" type="application/pdf" class="attachment-embed">${download}`;
  }
  return download;
}

function renderEntry(entry: Entry, allEntries: Entry[], attachments: Attachment[], demo: boolean): string {
  const lateDays = recordedLateByDays(entry);
  const lateMarker = lateDays !== undefined ? `<span class="late-marker">${t.recordedLater(lateDays)}</span>` : "";

  const links = getCorrectionLinks(entry, allEntries);
  const correctionMarkers = [
    links.corrects
      ? `<p class="correction-marker">${t.corrects(escapeHtml(links.corrects.text.slice(0, 80)), formatDateTime(links.corrects.occurredAt))}</p>`
      : "",
    ...links.correctedBy.map(
      (c) => `<p class="correction-marker">${t.correctedBy(formatDateTime(c.occurredAt))}</p>`,
    ),
  ].join("");

  const structured = entry.measurement
    ? `<p class="structured">${t.measurement(escapeHtml(entry.measurement.room), formatNumber(entry.measurement.tempC), formatNumber(entry.measurement.humidityPct))}</p>`
    : entry.ventilation
      ? `<p class="structured">${t.ventilation(escapeHtml(entry.ventilation.room), entry.ventilation.durationMin)}</p>`
      : // photo-room: a photo's room; one recorded before rooms were asked has none.
        entry.kind === "attachment" && entry.room
        ? `<p class="structured">${t.photoRoom(escapeHtml(entry.room))}</p>`
        : "";

  const communication =
    entry.kind === "communication"
      ? `<p class="structured">${
          entry.direction === "in"
            ? t.incomingFrom(escapeHtml(entry.counterparty ?? ""))
            : t.outgoingTo(escapeHtml(entry.counterparty ?? ""))
        }</p>`
      : "";

  const entryAttachments = attachments
    .filter((a) => entry.attachmentIds.includes(a.id))
    .map(renderAttachment)
    .join("");

  const followUp = entry.followUpOn
    ? `<p class="follow-up">${t.followUp(formatDate(entry.followUpOn))}</p>`
    : "";

  return `
    <article class="entry">
      ${demo ? `<p class="demo-notice">${t.demoEntryNotice}</p>` : ""}
      <header>
        <span class="kind">${de.entryForm.types[typeOf(entry)]}</span>
        <time datetime="${entry.occurredAt}">${formatDateTime(entry.occurredAt)}</time>
        <span class="recorded-at">${t.recordedAt(formatDateTime(entry.recordedAt))}</span>
        ${lateMarker}
      </header>
      ${entry.text ? `<p>${escapeHtml(entry.text)}</p>` : ""}
      ${structured}
      ${communication}
      ${correctionMarkers}
      ${followUp}
      ${entryAttachments}
    </article>`;
}

function renderObligation(obligation: Obligation, caseRecord: Case): string {
  const info = getObligationRuleInfo(obligation, caseRecord);
  const detail = [
    info.basis ? `<p>${de.dueList.basis(escapeHtml(info.basis))}</p>` : "",
    info.note ? `<p>${de.dueList.note(escapeHtml(info.note))}</p>` : "",
    info.hint ? `<p>${de.dueList.note(escapeHtml(info.hint))}</p>` : "",
    obligation.dismissedReason
      ? `<p>${de.dueList.dismissedReason(escapeHtml(obligation.dismissedReason))}</p>`
      : "",
  ].join("");

  return `
    <li class="obligation">
      <strong>${escapeHtml(obligation.label)}</strong>
      — ${t.obligationLine(de.dueList.states[obligation.state], formatDate(obligation.dueAt))}
      <p class="rule-set-version">${de.dueList.ruleSetVersion(escapeHtml(obligation.ruleSetVersion))}</p>
      ${detail}
    </li>`;
}

/**
 * JSON.stringify does not escape `<`, so a tenant's own free text
 * containing the literal sequence `</script` would otherwise close
 * this tag early in the browser's HTML parser -- silently truncating
 * the machine-readable block and breaking whatever HTML follows it.
 * Escaping `<` to its unicode escape is the standard fix for embedding
 * JSON inside a <script> tag; it round-trips through JSON.parse
 * unchanged since < is just an ordinary escaped character to it.
 */
function serialiseForScriptTag(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * Task 4.4: the case file takes the unfiltered answer. Each recurring
 * step's occurrences are stated here -- how many were recorded, and
 * every missed one by its date, as a gap, never among the satisfied --
 * rather than as dozens of elapsed rows among the one-off deadlines.
 */
function renderSeries(input: RenderCaseFileInput): string {
  if (!isPlaybookVersionBundled(input.case.playbookVersion)) return "";
  const steps = (getPinnedPlaybookSteps(input.case) ?? []).filter(isRecurring);
  if (steps.length === 0) return "";
  const today = input.today ?? new Date();

  const sections = steps.map((step) => {
    const occurrences = deriveStepOccurrences({
      step,
      caseCreatedAt: input.case.createdAt,
      timeZone: caseTimeZone(input.case),
      entries: input.entries,
      obligations: input.obligations,
      today,
    });
    const tally = tallyOccurrences(occurrences);
    const gaps = occurrences.filter((o) => o.status === "missed");
    const dismissal = input.obligations.find(
      (o) => o.kind === "playbook_step" && o.playbookStepId === step.id && o.state === "dismissed",
    );
    return `
    <article class="series">
      <h3>${escapeHtml(step.label)}</h3>
      <p>${t.seriesTally(tally.recorded, tally.expected, tally.gaps)}</p>
      ${dismissal?.dismissedReason ? `<p>${t.seriesDismissed(escapeHtml(dismissal.dismissedReason))}</p>` : ""}
      <h4>${t.gapsHeading}</h4>
      ${gaps.length ? `<ul class="gaps">${gaps.map((g) => `<li>${formatDateTime(g.dueAt)}</li>`).join("")}</ul>` : `<p>${t.gapsNone}</p>`}
    </article>`;
  });

  return `
<section class="series-list">
  ${input.demo ? `<p class="demo-notice">${t.demoNotice}</p>` : ""}
  <h2>${t.seriesHeading}</h2>
  ${sections.join("")}
</section>`;
}

function isRecurringOccurrence(obligation: Obligation, caseRecord: Case): boolean {
  if (obligation.kind !== "playbook_step" || !isPlaybookVersionBundled(caseRecord.playbookVersion)) return false;
  const step = getPinnedPlaybookSteps(caseRecord)?.find((s) => s.id === obligation.playbookStepId);
  return step !== undefined && isRecurring(step);
}

export function generateCaseFileHtml(input: RenderCaseFileInput): string {
  const demo = input.demo === true;
  // A demo file says so on every section and entry, and under every
  // printed page -- a fixed layer repeats on each page in print (C75).
  const demoNotice = demo ? `<p class="demo-notice">${t.demoNotice}</p>` : "";
  const sortedEntries = [...input.entries].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  // Recurring occurrences are stated per step in renderSeries; the two
  // lists below carry the one-off deadlines.
  const sortedObligations = sortObligationsForDisplay(
    input.obligations.filter((o) => !isRecurringOccurrence(o, input.case)),
  );
  const elapsed = sortedObligations.filter((o) => o.state === "elapsed");
  const rest = sortedObligations.filter((o) => o.state !== "elapsed");

  const bundle: CaseFileBundle = {
    format: CASE_FILE_FORMAT,
    formatVersion: CASE_FILE_FORMAT_VERSION,
    ruleSetVersion: input.case.ruleSetVersion,
    playbookVersion: input.case.playbookVersion,
    entryCount: input.entries.length,
    case: input.case,
    entries: input.entries,
    attachments: input.attachments,
    obligations: input.obligations,
    ...(input.demo && { demo: true as const }),
  };

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${escapeHtml(input.case.name)}</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; line-height: 1.5; color: #111; background: #fff; color-scheme: light; }
  header.case-header { border-bottom: 2px solid #333; margin-bottom: 1.5rem; padding-bottom: 1rem; }
  .notices { background: #f5f5f5; border-left: 4px solid #666; padding: 0.75rem 1rem; margin-bottom: 1.5rem; font-size: 0.9rem; }
  .notices p { margin: 0.25rem 0; }
  section { margin-bottom: 2rem; }
  .entry { border-bottom: 1px solid #ddd; padding: 0.75rem 0; }
  .entry header { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: baseline; font-size: 0.85rem; color: #555; }
  .kind { font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
  .late-marker { color: #9a5b00; }
  .structured { font-variant-numeric: tabular-nums; }
  .correction-marker { font-style: italic; color: #555; }
  .attachment-image { max-width: 100%; margin-top: 0.5rem; }
  .obligation { margin-bottom: 1rem; }
  .rule-set-version { font-size: 0.8rem; color: #666; }
  .demo-notice { border: 2px solid #c4304a; color: #8f1d31; font-weight: 700; padding: 0.25rem 0.5rem; margin: 0.5rem 0; }
  .demo-watermark { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 1; }
  .demo-watermark span { transform: rotate(-35deg); font-size: 3.5rem; font-weight: 800; color: rgba(196, 48, 74, 0.18); white-space: nowrap; }
  @media print { .demo-watermark span { color: rgba(196, 48, 74, 0.25); } }
</style>
</head>
<body>
${demo ? `<div class="demo-watermark" aria-hidden="true"><span>${t.demoWatermark}</span></div>` : ""}
<header class="case-header">
  ${demoNotice}
  <h1>${escapeHtml(input.case.name)}</h1>
  <p>${t.noticedOn(escapeHtml(input.case.roomOrLocation), formatDate(input.case.noticedOn))}</p>
</header>

${renderNotices(input.case, demo)}

<section class="obligations">
  ${demoNotice}
  <h2>${t.elapsedHeading}</h2>
  ${elapsed.length ? `<ul>${elapsed.map((o) => renderObligation(o, input.case)).join("")}</ul>` : `<p>${t.none}</p>`}
  <h2>${t.otherHeading}</h2>
  ${rest.length ? `<ul>${rest.map((o) => renderObligation(o, input.case)).join("")}</ul>` : `<p>${t.none}</p>`}
</section>
${renderSeries(input)}

<section class="entries">
  ${demoNotice}
  <h2>${t.entriesHeading}</h2>
  ${sortedEntries.map((e) => renderEntry(e, input.entries, input.attachments, demo)).join("")}
</section>

<script type="application/json" id="mieter-buddy-data">${serialiseForScriptTag(bundle)}</script>
</body>
</html>`;
}
