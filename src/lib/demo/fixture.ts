import type { CaseFileBundle } from "@/lib/case-file/types";
import { CASE_FILE_FORMAT, CASE_FILE_FORMAT_VERSION } from "@/lib/case-file/types";
import type { Attachment, Case, Entry } from "@/lib/domain/types";
import { recomputeObligations, restoreCaseBundle, satisfyObligation } from "@/lib/domain/store";
import { scheduledDueTimes } from "@/lib/rules/engine";
import { PLAYBOOK_VERSION, RULE_SET_VERSION, getPinnedPlaybookSteps } from "@/lib/rules/load";
import { caseTimeZone, deviceTimeZone, instantOnDate, localDateOf, wallTimeOf } from "@/lib/rules/zoned-time";
import { DEMO_PHOTO_BYTES, DEMO_PHOTO_JPEG_BASE64 } from "./demo-photo";

/**
 * The demo's fictional damp case (demo-mode/spec.md, C75). Every time is
 * an offset from the moment the demo loads, so the case is current on
 * any start date: some obligations open, the overview showing recorded,
 * partly recorded and missed days. Recurring steps are recorded at the
 * times the real schedule makes them due (scheduledDueTimes), so the
 * tally and the overview treat the demo exactly as a real case -- with
 * one day missed outright, some days half done, and one day with a
 * surplus reading that fills no other occurrence.
 */

const DAY = 86_400_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;

/** How long before "now" the demo case was started. */
export const DEMO_CASE_AGE_DAYS = 20;

const CASE_ID = "demo-case";
const MISSED_DAY = 6; // nothing recorded at all
const HALF_DAYS = new Set([3, 10, 15]); // readings only, no airing
const SURPLUS_DAY = 8; // one extra reading that fills nothing else

let seq = 0;
const nextId = () => `demo-e${++seq}`;

function iso(ms: number): string {
  return new Date(ms).toISOString();
}

export function buildDemoBundle(now: Date, timeZone: string = deviceTimeZone()): CaseFileBundle {
  seq = 0;
  // Started at 07:30 on its first day in the case's zone, as a tenant would.
  const firstDay = localDateOf(new Date(now.getTime() - DEMO_CASE_AGE_DAYS * DAY), timeZone);
  const created = instantOnDate(firstDay, 7, 30, timeZone).getTime();
  const caseRecord: Case = {
    id: CASE_ID,
    name: "Schimmel im Schlafzimmer (Beispiel)",
    defectType: "damp_mould",
    roomOrLocation: "Schlafzimmer, Außenwand Nord",
    noticedOn: iso(created - 2 * DAY).slice(0, 10),
    state: "open",
    createdAt: iso(created),
    ruleSetVersion: RULE_SET_VERSION,
    playbookVersion: PLAYBOOK_VERSION,
    clockInconsistent: false,
    timeZone,
  };

  const entries: Entry[] = [];
  const attachments: Attachment[] = [];
  const add = (e: Omit<Entry, "id" | "caseId" | "deleted" | "attachmentIds"> & { attachmentIds?: string[] }) => {
    const entry: Entry = { id: nextId(), caseId: CASE_ID, deleted: false, attachmentIds: [], ...e };
    entries.push(entry);
    return entry;
  };
  // Calendar days in the case's zone, so a clock-change day counts as one day.
  const dayOf = (ms: number) =>
    Math.round((Date.parse(localDateOf(new Date(ms), timeZone)) - Date.parse(firstDay)) / DAY);

  // Recurring steps, recorded shortly after each occurrence falls due.
  const steps = getPinnedPlaybookSteps(caseRecord) ?? [];
  const readingIds: string[] = [];
  for (const step of steps.filter((s) => s.schedule)) {
    const dueTimes = scheduledDueTimes(step, caseRecord.createdAt, now, caseTimeZone(caseRecord));
    dueTimes.forEach((due, i) => {
      const d = dayOf(due.getTime());
      const isCurrent = i === dueTimes.length - 1;
      if (isCurrent || d === MISSED_DAY) return; // leave the current one open; one day missed outright
      if (HALF_DAYS.has(d) && step.id !== "dm-readings") return;
      const at = due.getTime() + 7 * MINUTE;
      if (at > now.getTime()) return;
      if (step.id === "dm-readings") {
        const reading = add({
          kind: "measurement",
          occurredAt: iso(at),
          recordedAt: iso(at + 2 * MINUTE),
          text: "",
          measurement: { tempC: 18.5 + (d % 3) * 0.5, humidityPct: 66 + (d % 6), room: "Schlafzimmer" },
          playbookStepId: step.id,
        });
        readingIds.push(reading.id);
        if (d === SURPLUS_DAY && wallTimeOf(due, caseRecord.timeZone!).hour < 12) {
          add({
            kind: "measurement",
            occurredAt: iso(at + 2 * HOUR),
            recordedAt: iso(at + 2 * HOUR + MINUTE),
            text: "Nach dem Duschen nochmal gemessen.",
            measurement: { tempC: 20, humidityPct: 78, room: "Schlafzimmer" },
            playbookStepId: step.id,
          });
        }
      } else if (step.id === "dm-vent") {
        add({
          kind: "ventilation",
          occurredAt: iso(at),
          recordedAt: iso(at + 12 * MINUTE),
          text: "",
          ventilation: { room: "Schlafzimmer", durationMin: 5 },
          playbookStepId: step.id,
        });
      } else if (step.id === "dm-photo") {
        const photo = add({
          kind: "attachment",
          room: "Schlafzimmer", // photo-room: a photo records its room
          occurredAt: iso(at),
          recordedAt: iso(at + 3 * MINUTE),
          text: "Wasserfleck in der Ecke zwischen Decke und Nordwand, Münze zum Größenvergleich.",
          playbookStepId: step.id,
          attachmentIds: attachments.length === 0 ? ["demo-photo-1"] : [],
        });
        if (attachments.length === 0) {
          attachments.push({
            id: "demo-photo-1",
            caseId: CASE_ID,
            entryId: photo.id,
            mimeType: "image/jpeg",
            byteSize: DEMO_PHOTO_BYTES,
            data: DEMO_PHOTO_JPEG_BASE64,
            originalFileName: "beispielbild-wasserfleck.jpg",
            metadataPreserved: false,
          });
        }
      } else {
        add({
          kind: "note",
          occurredAt: iso(at),
          recordedAt: iso(at + 5 * MINUTE),
          text: "Heizung auf Stufe 3, Raum tagsüber um 20 °C.",
          playbookStepId: step.id,
        });
      }
    });
  }

  // Correspondence, a late note and a correction.
  add({
    kind: "communication",
    direction: "out",
    counterparty: "Hausverwaltung Brandt",
    occurredAt: iso(created + 1 * DAY + 9 * HOUR),
    recordedAt: iso(created + 1 * DAY + 9 * HOUR + 20 * MINUTE),
    text: "Schimmel an der Nordwand schriftlich gemeldet und um Besichtigung gebeten.",
  });
  add({
    kind: "communication",
    direction: "in",
    counterparty: "Hausverwaltung Brandt",
    occurredAt: iso(created + 5 * DAY + 14 * HOUR),
    recordedAt: iso(created + 5 * DAY + 18 * HOUR),
    // No trade firm and no follow-up (demo-only-presentation): kept as the
    // demo's one incoming message. Draft wording, for the project owner.
    text: "Eingang der Meldung bestätigt.",
  });
  add({
    kind: "note",
    occurredAt: iso(created + 4 * DAY + 10 * HOUR),
    recordedAt: iso(created + 7 * DAY + 20 * HOUR), // recorded three days late
    text: "Wasserfleck an der Decke über dem Fenster, etwa handtellergroß.",
  });
  const corrected = readingIds[4];
  if (corrected) {
    const target = entries.find((e) => e.id === corrected)!;
    add({
      kind: "correction",
      occurredAt: target.recordedAt,
      recordedAt: iso(new Date(target.recordedAt).getTime() + 10 * MINUTE),
      text: "Tippfehler: Die Luftfeuchtigkeit lag bei 74 %, nicht 47 %.",
      correctsEntryId: corrected,
    });
  }

  return {
    format: CASE_FILE_FORMAT,
    formatVersion: CASE_FILE_FORMAT_VERSION,
    ruleSetVersion: RULE_SET_VERSION,
    playbookVersion: PLAYBOOK_VERSION,
    entryCount: entries.length,
    case: caseRecord,
    entries,
    attachments,
    obligations: [],
  };
}

/**
 * Loads the demo case into the database this page selected: restored
 * without obligations, then derived by the engine at `now`, and the
 * landlord notification satisfied by the letter that made it -- through
 * the same store actions a tenant's own case goes through.
 */
export async function loadDemoCase(now: Date = new Date()): Promise<Case> {
  const bundle = buildDemoBundle(now);
  const restored = await restoreCaseBundle(bundle, now);
  const obligations = await recomputeObligations(restored.id, now);
  const notify = obligations.find((o) => o.kind === "notify_landlord");
  const letter = bundle.entries.find((e) => e.kind === "communication" && e.direction === "out");
  if (notify && letter && notify.state !== "done") {
    await satisfyObligation(notify.id, letter.id, now);
  }
  return restored;
}
