import { getDb } from "./db";
import type { Attachment, Case, Entry, Obligation } from "./types";
import type { RefusalCode } from "./refusals";
import { deriveObligations } from "@/lib/rules/engine";
import {
  assertPinnedVersionsBundled,
  getPinnedPlaybookSteps,
  getRules,
  isPlaybookVersionBundled,
  isRuleSetVersionBundled,
} from "@/lib/rules/load";
import type { CaseFileBundle } from "@/lib/case-file/types";

/**
 * The only way the rest of the app touches the working copy. Enforces
 * the four invariants from docs/product-brief.md §7.3 at the
 * store layer, not by convention:
 *
 *   1. No Entry or Attachment is ever updated or deleted -- enforced
 *      structurally: this module exports no update/delete function for
 *      either, so there is no code path that could do it (task 2.2).
 *   2. occurredAt <= recordedAt for every entry -- addEntry sets
 *      recordedAt itself and rejects a future occurredAt.
 *   3. Every Obligation has a non-empty ruleSetVersion -- addObligation
 *      rejects an empty one.
 *   4. An Attachment exists only with a parent Entry -- addAttachment
 *      rejects one whose entryId doesn't resolve to an existing entry
 *      in the same case.
 */

/**
 * A refusal in the store's own terms. `code` is set when the tenant's
 * input caused it; the text they read is looked up by that code in the
 * string resource (see refusals.ts), never taken from `message`.
 */
export class InvariantViolationError extends Error {
  constructor(
    message: string,
    readonly code?: RefusalCode,
  ) {
    super(message);
  }
}

function newId(): string {
  return crypto.randomUUID();
}

// --- Case -------------------------------------------------------------

export type NewCase = Omit<Case, "id" | "createdAt" | "state" | "clockInconsistent">;

function validateNewCase(input: NewCase, today: Date): void {
  if (input.name.length < 1 || input.name.length > 120) {
    throw new InvariantViolationError("Case.name must be 1-120 characters", "caseNameLength");
  }
  if (input.roomOrLocation.length < 1 || input.roomOrLocation.length > 80) {
    throw new InvariantViolationError("Case.roomOrLocation must be 1-80 characters", "caseLocationLength");
  }
  const noticedOn = new Date(`${input.noticedOn}T00:00:00.000Z`);
  if (Number.isNaN(noticedOn.getTime())) {
    throw new InvariantViolationError(`noticedOn is not a valid date: ${input.noticedOn}`, "noticedOnInvalid");
  }
  if (noticedOn.getTime() > today.getTime()) {
    throw new InvariantViolationError("noticedOn must not be in the future", "noticedOnFuture");
  }
}

/**
 * Refuses if a case already exists -- "The system SHALL hold exactly
 * one case as its working copy" (case-management/spec.md) is enforced
 * here, not left to callers to remember. Starting a second one goes
 * through replaceCase, which makes the replacement explicit rather
 * than silent.
 */
export async function createCase(input: NewCase, today: Date = new Date()): Promise<Case> {
  validateNewCase(input, today);

  const existing = await getDb().cases.count();
  if (existing > 0) {
    throw new InvariantViolationError(
      "A working copy already exists -- use replaceCase to replace it explicitly",
      "workingCopyExists",
    );
  }

  const record: Case = {
    ...input,
    id: newId(),
    state: "open",
    createdAt: today.toISOString(),
    clockInconsistent: false,
  };
  await getDb().cases.add(record);
  await recomputeObligations(record.id, today); // trigger: case created (task 3.7)
  return record;
}

export interface WorkingCopySummary {
  case: Case;
  entryCount: number;
  lastEntryAt: string | undefined;
}

/**
 * The working copy's own facts -- entry count and last-entry time.
 * Neither "how far the file is behind" (case-management/spec.md's
 * "starting a case while one is open" warning, and the home screen's
 * own indicator) depends only on this: both also need the file side of
 * the comparison, which is `getBehindStatus` in
 * `@/lib/case-file/file-link` (task 10.2).
 */
export async function getWorkingCopySummary(): Promise<WorkingCopySummary | undefined> {
  const existing = await getDb().cases.toArray();
  if (existing.length === 0) return undefined;
  const [caseRecord] = existing;

  const entries = await listEntriesForCase(caseRecord.id);
  return {
    case: caseRecord,
    entryCount: entries.length,
    lastEntryAt: entries.at(-1)?.recordedAt,
  };
}

/**
 * The explicit, warned-first replacement path (case-management/spec.md:
 * "Opening another case file SHALL replace it"; export-backup/spec.md:
 * "SHALL NOT merge them"). Discards the current working copy entirely
 * -- not a merge, not a soft-delete -- and starts the new one.
 */
export async function replaceCase(input: NewCase, today: Date = new Date()): Promise<Case> {
  validateNewCase(input, today);
  await getDb().transaction(
    "rw",
    getDb().cases,
    getDb().entries,
    getDb().attachments,
    getDb().obligations,
    getDb().fileLinks,
    async () => {
      await getDb().cases.clear();
      await getDb().entries.clear();
      await getDb().attachments.clear();
      await getDb().obligations.clear();
      await getDb().fileLinks.clear(); // the old case's file link would name the wrong case
    },
  );

  const record: Case = {
    ...input,
    id: newId(),
    state: "open",
    createdAt: today.toISOString(),
    clockInconsistent: false,
  };
  await getDb().cases.add(record);
  await recomputeObligations(record.id, today);
  return record;
}

/**
 * Loads a case file's bundle wholesale (task 9.2's "restores exactly
 * as at save time", task 9.4's "SHALL NOT merge"). parse.ts's own
 * refusal rules (task 9.3) already ran before this is ever called --
 * this function does not re-validate content, it persists exactly what
 * the file said, replacing whatever working copy existed. Ids,
 * timestamps and states all come from the file unchanged; this is a
 * restore, not a fresh creation, so it does not go through
 * createCase/addEntry's own validation or id generation.
 *
 * Also records a fresh FileLink with no handle (task 10.1/10.2):
 * opening a file via an `<input type="file">` never yields a
 * FileSystemFileHandle -- only `showSaveFilePicker` does -- but the
 * working copy now matches this file exactly, so it starts at zero
 * entries behind rather than appearing behind until the next save.
 */
export async function restoreCaseBundle(
  bundle: CaseFileBundle,
  today: Date = new Date(),
): Promise<Case> {
  await getDb().transaction(
    "rw",
    getDb().cases,
    getDb().entries,
    getDb().attachments,
    getDb().obligations,
    getDb().fileLinks,
    async () => {
      await getDb().cases.clear();
      await getDb().entries.clear();
      await getDb().attachments.clear();
      await getDb().obligations.clear();
      await getDb().fileLinks.clear();
      await getDb().cases.add(bundle.case);
      await getDb().entries.bulkAdd(bundle.entries);
      await getDb().attachments.bulkAdd(bundle.attachments);
      await getDb().obligations.bulkAdd(bundle.obligations);
      await getDb().fileLinks.add({
        caseId: bundle.case.id,
        entryCountAtSave: bundle.entryCount,
        savedAt: today.toISOString(),
      });
    },
  );
  return bundle.case;
}

/**
 * Opening a case file (obligations-engine/spec.md, "Recompute on exactly
 * five triggers": a case file being opened). Restores the bundle exactly
 * as saved, then recomputes against `today`, so whatever fell due while
 * the file sat unopened shows as elapsed (C81). Done and dismissed states
 * carried in the file are facts and survive the recompute.
 */
export async function openCaseFile(bundle: CaseFileBundle, today: Date = new Date()): Promise<Case> {
  const restored = await restoreCaseBundle(bundle, today);
  await recomputeObligations(restored.id, today);
  return restored;
}

/**
 * The application-start trigger (same requirement): when the app opens
 * with a working copy, its obligations are recomputed against `today`
 * before anything shows them (C81). A case pinned to a rule-set or
 * playbook version this application does not carry is left as it is --
 * it is refused, never re-derived.
 */
export async function startWorkingCopy(today: Date = new Date()): Promise<WorkingCopySummary | undefined> {
  const summary = await getWorkingCopySummary();
  if (!summary) return undefined;
  if (isRuleSetVersionBundled(summary.case.ruleSetVersion) && isPlaybookVersionBundled(summary.case.playbookVersion)) {
    await recomputeObligations(summary.case.id, today);
  }
  return summary;
}

/**
 * "Forget everything" (case-management/spec.md): clears the working
 * copy and the pairing in one action. Deliberately does not touch --
 * cannot touch -- any case file the tenant has already exported; the
 * caller is responsible for the typed-confirmation UI and for the
 * wording that says so (task 5.3), since that's a presentation concern,
 * not a store one.
 */
export async function forgetWorkingCopy(): Promise<void> {
  await getDb().transaction(
    "rw",
    getDb().cases,
    getDb().entries,
    getDb().attachments,
    getDb().obligations,
    getDb().fileLinks,
    async () => {
      await getDb().cases.clear();
      await getDb().entries.clear();
      await getDb().attachments.clear();
      await getDb().obligations.clear();
      await getDb().fileLinks.clear();
    },
  );
}

export async function getCase(id: string): Promise<Case | undefined> {
  return getDb().cases.get(id);
}

// --- Entry --------------------------------------------------------------

export type NewEntry = Omit<Entry, "id" | "recordedAt" | "deleted">;

/**
 * Field-level validation from journal/spec.md and measurements/spec.md,
 * enforced here rather than left to the form (task 6.1/6.2): a
 * measurement or ventilation entry saved through any other path -- a
 * bug, a future API caller -- gets the same guarantee.
 */
function validateNewEntry(input: NewEntry): void {
  if (input.text.length > 4000) {
    throw new InvariantViolationError("Entry.text must be at most 4000 characters", "entryTextTooLong");
  }

  if (input.kind === "measurement") {
    const m = input.measurement;
    if (!m) throw new InvariantViolationError("A measurement entry requires measurement data", "measurementMissing");
    if (m.tempC < -20 || m.tempC > 60) {
      throw new InvariantViolationError("tempC must be between -20 and 60°C", "temperatureOutOfRange");
    }
    if (!Number.isInteger(m.humidityPct) || m.humidityPct < 0 || m.humidityPct > 100) {
      throw new InvariantViolationError("humidityPct must be an integer between 0 and 100", "humidityOutOfRange");
    }
  }

  if (input.kind === "ventilation") {
    const v = input.ventilation;
    if (!v) throw new InvariantViolationError("A ventilation entry requires ventilation data", "ventilationMissing");
    if (!Number.isInteger(v.durationMin) || v.durationMin < 1 || v.durationMin > 240) {
      throw new InvariantViolationError("durationMin must be an integer between 1 and 240", "durationOutOfRange");
    }
  }

  if (input.kind === "communication") {
    if (!input.direction) {
      throw new InvariantViolationError("A communication entry requires a direction", "directionMissing");
    }
    if (!input.counterparty || input.counterparty.length < 1 || input.counterparty.length > 120) {
      throw new InvariantViolationError("A communication entry requires a counterparty (1-120 chars)", "counterpartyMissing");
    }
  }

  // journal/spec.md (photo-room): a new photo records its room. Checked here,
  // on adding, and never on restoring a file, so older photos stay valid.
  if (input.kind === "attachment") {
    const room = input.room?.trim() ?? "";
    if (room.length < 1 || room.length > 80) {
      throw new InvariantViolationError("A photo entry requires a room (1-80 chars)", "photoRoomMissing");
    }
  }

  if (input.kind === "correction" && !input.correctsEntryId) {
    throw new InvariantViolationError("A correction entry requires correctsEntryId", "correctionTargetMissing");
  }
}

export async function addEntry(input: NewEntry, today: Date = new Date()): Promise<Entry> {
  const occurredAt = new Date(input.occurredAt);

  if (Number.isNaN(occurredAt.getTime())) {
    throw new InvariantViolationError(`occurredAt is not a valid date: ${input.occurredAt}`, "occurredAtInvalid");
  }
  if (occurredAt.getTime() > today.getTime()) {
    throw new InvariantViolationError(
      "occurredAt must not be in the future (occurredAt <= recordedAt)",
      "occurredAtFuture",
    );
  }
  validateNewEntry(input);

  // the edge case table's (docs/product-brief.md §7.8) "storage quota exceeded mid-save": entry + the clock-flag
  // update + the obligation recompute all happen in one transaction,
  // so a quota failure partway through (or any other failure) leaves
  // none of them applied rather than an entry with no obligations
  // recomputed against it, or a case falsely left unflagged.
  return getDb().transaction("rw", getDb().cases, getDb().entries, getDb().obligations, async () => {
    if (input.kind === "correction" && input.correctsEntryId) {
      const corrected = await getDb().entries.get(input.correctsEntryId);
      if (!corrected || corrected.caseId !== input.caseId) {
        throw new InvariantViolationError(
          `correctsEntryId "${input.correctsEntryId}" does not reference an existing entry in this case`,
          "correctionTargetMissing",
        );
      }
    }

    const record: Entry = {
      ...input,
      id: newId(),
      recordedAt: today.toISOString(),
      deleted: false,
    };
    // Written immediately, without further tenant action (task 2.3) --
    // there is no separate "save" step; the working copy is current
    // the moment this resolves.
    await getDb().entries.add(record);

    // the edge case table's (docs/product-brief.md §7.8) "clock skew or device clock changed backwards": still save
    // (above; there is no rejection here), but flag the case once a
    // new recordedAt precedes the latest one already on record for it.
    // A one-off comparison against the current max is all this needs
    // -- once the case is flagged it stays flagged, since the anomaly
    // already happened and reconstructing full history afterward isn't
    // possible from random-UUID ids anyway (see the Case.clockInconsistent
    // comment in types.ts).
    const latestRecordedAt = await latestRecordedAtForCase(record.caseId, record.id);
    if (latestRecordedAt && record.recordedAt < latestRecordedAt) {
      await getDb().cases.update(record.caseId, { clockInconsistent: true });
    }

    await recomputeObligations(record.caseId, today); // trigger: entry added (task 3.7)
    return record;
  });
}

async function latestRecordedAtForCase(caseId: string, excludingEntryId: string): Promise<string | undefined> {
  const entries = await getDb().entries.where("caseId").equals(caseId).toArray();
  let latest: string | undefined;
  for (const entry of entries) {
    if (entry.id === excludingEntryId) continue;
    if (!latest || entry.recordedAt > latest) latest = entry.recordedAt;
  }
  return latest;
}

export async function getEntry(id: string): Promise<Entry | undefined> {
  return getDb().entries.get(id);
}

export async function listEntriesForCase(caseId: string): Promise<Entry[]> {
  return getDb().entries.where("caseId").equals(caseId).sortBy("occurredAt");
}

// --- Attachment -----------------------------------------------------------

export type NewAttachment = Omit<Attachment, "id" | "metadataPreserved"> & { id?: string };

export async function addAttachment(input: NewAttachment): Promise<Attachment> {
  const parent = await getDb().entries.get(input.entryId);
  if (!parent) {
    throw new InvariantViolationError(
      `Attachment.entryId "${input.entryId}" does not reference an existing entry`,
    );
  }
  if (parent.caseId !== input.caseId) {
    throw new InvariantViolationError(
      `Attachment.caseId does not match its parent entry's caseId`,
    );
  }

  const record: Attachment = {
    ...input,
    id: input.id ?? newId(),
    metadataPreserved: false,
  };
  await getDb().attachments.add(record);
  return record;
}

export async function listAttachmentsForEntry(entryId: string): Promise<Attachment[]> {
  return getDb().attachments.where("entryId").equals(entryId).toArray();
}

export async function listAttachmentsForCase(caseId: string): Promise<Attachment[]> {
  return getDb().attachments.where("caseId").equals(caseId).toArray();
}

/**
 * The only way to create an entry that has attachments. `Entry.attachmentIds`
 * has to be set at creation (entries are never updated -- task 2.2's
 * invariant), and `Attachment.entryId` has to reference a real entry
 * (this store's own invariant 4) -- so the ids are generated first, the
 * entry is written carrying them, and only then are the attachment rows
 * written with those exact ids. Neither order alone works; this is the
 * one that does.
 *
 * Wrapped in one transaction (the edge case table's (docs/product-brief.md §7.8) "storage quota exceeded mid-save"):
 * attachment payloads are the actual quota risk, and without this an
 * entry could commit with attachmentIds pointing at attachment rows
 * that then failed to write, which is exactly the inconsistent working
 * copy the requirement rules out. addEntry/addAttachment's own writes
 * join this transaction rather than opening their own, since Dexie
 * joins a nested transaction to an already-open one covering its
 * tables.
 */
export async function addEntryWithAttachments(
  input: Omit<NewEntry, "attachmentIds">,
  files: Array<Omit<NewAttachment, "id" | "caseId" | "entryId">>,
  today: Date = new Date(),
): Promise<{ entry: Entry; attachments: Attachment[] }> {
  return getDb().transaction(
    "rw",
    getDb().cases,
    getDb().entries,
    getDb().attachments,
    getDb().obligations,
    async () => {
      const attachmentIds = files.map(() => newId());
      const entry = await addEntry({ ...input, attachmentIds }, today);
      const attachments = await Promise.all(
        files.map((file, i) =>
          addAttachment({ ...file, id: attachmentIds[i], caseId: entry.caseId, entryId: entry.id }),
        ),
      );
      return { entry, attachments };
    },
  );
}

// --- Obligation -------------------------------------------------------

export type NewObligation = Omit<Obligation, "id" | "createdAt">;

export async function addObligation(input: NewObligation): Promise<Obligation> {
  if (!input.ruleSetVersion) {
    throw new InvariantViolationError("Obligation.ruleSetVersion must not be empty");
  }

  const record: Obligation = {
    ...input,
    id: newId(),
    createdAt: new Date().toISOString(),
  };
  await getDb().obligations.add(record);
  return record;
}

export async function listObligationsForCase(caseId: string): Promise<Obligation[]> {
  return getDb().obligations.where("caseId").equals(caseId).toArray();
}

export async function getObligation(id: string): Promise<Obligation | undefined> {
  return getDb().obligations.get(id);
}

// --- Recomputation (task 3.7: the five triggers) -----------------------

/**
 * Re-derives and persists a case's obligations. Called directly by
 * createCase and addEntry (below); "case file opened" and "app start"
 * are the caller's job to invoke this at, since neither exists as a
 * concept yet (export-backup's reader is section 9; there is no app
 * shell yet to have a "start" event). satisfyObligation and
 * dismissObligation call it too, covering "obligation satisfied".
 */
export async function recomputeObligations(
  caseId: string,
  today: Date = new Date(),
): Promise<Obligation[]> {
  const caseRecord = await getDb().cases.get(caseId);
  if (!caseRecord) {
    throw new InvariantViolationError(`recomputeObligations: no case "${caseId}"`);
  }

  // Derived only against the versions the case is pinned to, never the
  // newest bundled ones (obligations-engine/spec.md: "SHALL NOT be
  // re-derived against a newer rule set"). A case pinned to a version
  // this application does not carry is refused here, not re-derived.
  assertPinnedVersionsBundled(caseRecord);

  const [entries, existingObligations] = await Promise.all([
    listEntriesForCase(caseId),
    listObligationsForCase(caseId),
  ]);

  const derived = deriveObligations({
    caseRecord,
    entries,
    existingObligations,
    rules: getRules(caseRecord.ruleSetVersion),
    playbookSteps: getPinnedPlaybookSteps(caseRecord),
    today,
  });

  await getDb().obligations.bulkPut(derived); // upsert by id -- states may change, never Entry/Attachment-style append-only
  return derived;
}

/**
 * Satisfying an obligation requires a linked entry (task 3.5), and one
 * entry may satisfy more than one obligation -- nothing here enforces
 * uniqueness on satisfiedByEntryId, which is the point. A recurring
 * playbook occurrence that has already become elapsed is explicitly not
 * satisfiable (playbooks/spec.md); every other elapsed obligation still
 * is, since there's no later occurrence of it to have superseded it.
 */
export async function satisfyObligation(
  obligationId: string,
  entryId: string,
  today: Date = new Date(),
): Promise<Obligation> {
  const obligation = await getDb().obligations.get(obligationId);
  if (!obligation) {
    throw new InvariantViolationError(`satisfyObligation: no obligation "${obligationId}"`);
  }
  if (obligation.state === "done" || obligation.state === "dismissed") {
    throw new InvariantViolationError(
      `Obligation "${obligationId}" is already ${obligation.state}`,
      "obligationAlreadyClosed",
    );
  }
  if (obligation.state === "elapsed" && obligation.kind === "playbook_step") {
    const caseRecord = await getDb().cases.get(obligation.caseId);
    const step = caseRecord
      ? getPinnedPlaybookSteps(caseRecord)?.find((s) => s.id === obligation.playbookStepId)
      : undefined;
    if (step?.schedule) {
      throw new InvariantViolationError(
        `Obligation "${obligationId}" is a superseded recurring occurrence and can no longer be satisfied`,
        "occurrenceSuperseded",
      );
    }
  }
  const entry = await getDb().entries.get(entryId);
  if (!entry) {
    throw new InvariantViolationError(`satisfyObligation: no entry "${entryId}"`);
  }

  const satisfied: Obligation = { ...obligation, state: "done", satisfiedByEntryId: entryId };
  await getDb().obligations.put(satisfied);
  await recomputeObligations(obligation.caseId, today); // trigger: obligation satisfied (task 3.7)
  return satisfied;
}

/**
 * Dismissing a recurring step stops its whole series (playbooks/spec.md).
 * Task 8.2 names the reason explicitly ("step dismissal with a recorded
 * reason") -- required, not optional, since a dismissal with nothing
 * said about why is exactly the kind of silent decision the rest of
 * this store's invariants exist to prevent.
 */
export async function dismissObligation(
  obligationId: string,
  reason: string,
  today: Date = new Date(),
): Promise<Obligation> {
  if (!reason.trim()) {
    throw new InvariantViolationError("A dismissal requires a reason", "dismissalReasonMissing");
  }
  const obligation = await getDb().obligations.get(obligationId);
  if (!obligation) {
    throw new InvariantViolationError(`dismissObligation: no obligation "${obligationId}"`);
  }
  if (obligation.state === "done" || obligation.state === "dismissed") {
    throw new InvariantViolationError(
      `Obligation "${obligationId}" is already ${obligation.state}`,
      "obligationAlreadyClosed",
    );
  }

  const dismissed: Obligation = { ...obligation, state: "dismissed", dismissedReason: reason };
  await getDb().obligations.put(dismissed);
  await recomputeObligations(obligation.caseId, today);
  return dismissed;
}
