/**
 * The domain model, as described in docs/product-brief.md §7.3.
 * All IDs are UUIDv4 strings. All timestamps are ISO 8601 with timezone,
 * except date-only fields, which are ISO date (YYYY-MM-DD). `recordedAt`
 * is always set by the system and is never editable.
 *
 * This file is the domain model, not the store layer -- see db.ts for
 * the four invariants enforced at the store layer (task 2.2).
 */

// The product's five types. The pilot offers only 'damp_mould' (C56).
export type DefectType =
  | "damp_mould"
  | "heating"
  | "noise"
  | "water_leak"
  | "other";

export type CaseState = "open" | "closed";

// Six stored kinds. The interface presents seven entry types over them
// (C71): Messung, Lüften, Foto, Eingehende Nachricht, Ausgehende
// Nachricht, Notiz, Korrektur. 'attachment' carries Foto;
// 'communication' carries both Nachricht types, separated by
// `direction`. The enum does not grow during the MVP.
export type EntryKind =
  | "note"
  | "measurement"
  | "ventilation"
  | "attachment"
  | "communication"
  | "correction";

export type Direction = "in" | "out";

export interface Case {
  id: string;
  name: string; // required, 1-120 chars
  defectType: DefectType;
  roomOrLocation: string; // required, 1-80 chars, free text
  noticedOn: string; // date-only, ISO; tenant-supplied
  state: CaseState;
  createdAt: string; // system
  ruleSetVersion: string; // pinned at creation, see docs/product-brief.md §7.4
  playbookVersion: string; // pinned at creation, see docs/product-brief.md §7.4
  // Added at C74 (task 12.2): the edge case table's (docs/product-brief.md §7.8) "clock skew or device clock
  // changed backwards" edge case asks the case to be "flagged" once a
  // new entry's recordedAt precedes an existing one's -- not
  // recoverable from the entries alone after the fact, since ids are
  // random UUIDs and don't preserve insertion order, so store.ts sets
  // this the moment addEntry itself observes the skew. Sticky once
  // true: the anomaly already happened and doesn't un-happen.
  // Same category of surfaced-during-implementation gap as `dueAt` on
  // Obligation below -- absent on a case created before this field
  // existed, which reads as `undefined` and is treated as `false`.
  clockInconsistent?: boolean;
  // Added at C80: the IANA zone the playbook's local times are read in,
  // pinned at creation like the two versions above, so a device that later
  // changes zone never moves a running case's schedule. Absent on a case
  // created before C80, which reads as Europe/Berlin (caseTimeZone).
  timeZone?: string;
}

export interface Entry {
  id: string;
  caseId: string;
  kind: EntryKind;
  occurredAt: string; // tenant-supplied; may be in the past, never future
  recordedAt: string; // system, immutable
  text: string; // the primary field, 0-4000 chars, used for everything
  measurement?: { tempC: number; humidityPct: number; room: string };
  ventilation?: { room: string; durationMin: number };
  direction?: Direction; // kind 'communication' only; required there (C71)
  counterparty?: string; // kind 'communication' only; required there, 1-120 chars
  room?: string; // kind 'attachment' (Foto) only; required on new entries, 1-80 chars (photo-room)
  followUpOn?: string; // date-only; raises a due item on that date, see docs/product-brief.md §7.4
  attachmentIds: string[]; // photos from the camera roll, PDFs from file storage
  playbookStepId?: string; // set when the entry was made from a due step
  correctsEntryId?: string; // kind 'correction' only
  deleted: false; // literal: entries are never deleted
}

export interface Attachment {
  id: string;
  caseId: string;
  entryId: string;
  mimeType: string; // image/jpeg, image/png, application/pdf
  byteSize: number;
  data: string; // base64; inlined into the case file
  originalFileName?: string;
  metadataPreserved: false; // literal: images are downscaled, see docs/product-brief.md §7.3
}

// A prompt derived from the rule set, the playbook, or a follow-up.
export interface Obligation {
  id: string;
  caseId: string;
  kind: "notify_landlord" | "declare_reservation" | "playbook_step" | "follow_up";
  dueOn: string; // date-only
  // Added at C73: dueOn alone can't distinguish same-day occurrences of a
  // step scheduled more than once a day (playbooks/spec.md's twice-daily
  // scenario -- schedule.atTimes: ["08:00", "20:00"]). dueAt carries the
  // full instant so the engine can tell the 08:00 occurrence has become
  // elapsed while the 20:00 one is still open; dueOn stays what every
  // display already reads and is set from the same instant for kinds
  // that were never recurring (notify_landlord, declare_reservation,
  // one-off playbook steps, follow-ups).
  dueAt: string; // ISO datetime
  label: string;
  state: "open" | "done" | "elapsed" | "dismissed";
  satisfiedByEntryId?: string;
  // Task 8.2 names this explicitly ("step dismissal with a recorded
  // reason"); only meaningful once state is "dismissed".
  dismissedReason?: string;
  ruleSetVersion: string; // the version that produced THIS date
  playbookStepId?: string;
  sourceEntryId?: string; // 'follow_up' only: the entry whose followUpOn created it
  createdAt: string;
}
