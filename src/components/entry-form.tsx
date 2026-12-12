"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cardVariants } from "@/components/ui/card";
import { NonEvidentialNotice } from "@/components/non-evidential-notice";
import {
  InvariantViolationError,
  addEntry,
  addEntryWithAttachments,
  getCase,
  getObligation,
  listEntriesForCase,
  satisfyObligation,
} from "@/lib/domain/store";
import { writeBackIfPossible } from "@/lib/case-file/file-link";
import { isQuotaExceededError } from "@/lib/domain/storage-budget";
import { getPinnedPlaybookSteps, isPlaybookVersionBundled } from "@/lib/rules/load";
import { estimateCaseFileSize, CASE_FILE_WARNING_BYTES } from "@/lib/attachments/case-file-size";
import { processAttachmentFile, type ProcessedAttachment } from "@/lib/attachments/process-file";
import {
  ENTRY_TYPES,
  acceptAttributeFor,
  directionOf,
  fileRuleFor,
  kindOf,
  typeForExpectedKind,
  typeOf,
  type EntryType,
  type FileRule,
} from "@/lib/domain/entry-types";
import type { Entry } from "@/lib/domain/types";
import { de } from "@/lib/strings/de";
import { useAppMode } from "@/components/app-mode";
import { describeError } from "@/lib/strings/describe-error";
import { formatDateTime } from "@/lib/strings/format";

/**
 * The single polymorphic entry form (task 6.1, revised by C71): seven
 * entry types named for what the tenant did, over the six stored kinds
 * (journal/spec.md) -- the stored kind is never shown. The free-text
 * field sits in the same place for every type and keeps what was
 * written when the type changes; the type's own fields appear beneath
 * it.
 */

const t = de.entryForm;

const OPENING_WORDS = 60;

function openingWords(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  return trimmed.length > OPENING_WORDS ? `${trimmed.slice(0, OPENING_WORDS)}…` : trimmed;
}

export function EntryForm({ caseId }: { caseId: string }) {
  const router = useRouter();
  const { routes } = useAppMode();
  const searchParams = useSearchParams();
  const obligationId = searchParams.get("obligationId") ?? undefined;

  const [type, setType] = useState<EntryType>("note");
  const [occurredAt, setOccurredAt] = useState(() => toLocalDateTimeInputValue(new Date()));
  const [text, setText] = useState("");
  const [tempC, setTempC] = useState("");
  const [humidityPct, setHumidityPct] = useState("");
  const [measurementRoom, setMeasurementRoom] = useState("");
  const [ventilationRoom, setVentilationRoom] = useState("");
  const [photoRoom, setPhotoRoom] = useState("");
  const [photoRoomError, setPhotoRoomError] = useState(false);
  const [durationMin, setDurationMin] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [counterpartyError, setCounterpartyError] = useState(false);
  const [correctsEntryId, setCorrectsEntryId] = useState("");
  const [followUpOn, setFollowUpOn] = useState("");
  const [existingEntries, setExistingEntries] = useState<Entry[]>([]);
  const [pendingFiles, setPendingFiles] = useState<ProcessedAttachment[]>([]);
  const [caseFileSizeSoFar, setCaseFileSizeSoFar] = useState(0);
  const [filesRemovedNotice, setFilesRemovedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const counterpartyRef = useRef<HTMLInputElement>(null);
  const photoRoomRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const kind = kindOf(type);
  const fileRule = fileRuleFor(type);

  // Task 6.5: pre-fill the type when opened from a due item, from the
  // playbook the case is pinned to.
  useEffect(() => {
    if (!obligationId) return;
    getObligation(obligationId).then(async (obligation) => {
      if (!obligation?.playbookStepId) return;
      const caseRecord = await getCase(caseId);
      if (!caseRecord || !isPlaybookVersionBundled(caseRecord.playbookVersion)) return;
      const step = getPinnedPlaybookSteps(caseRecord)?.find((s) => s.id === obligation.playbookStepId);
      if (step?.expectedEntryKind) setType(typeForExpectedKind(step.expectedEntryKind));
    });
  }, [obligationId, caseId]);

  useEffect(() => {
    listEntriesForCase(caseId).then(setExistingEntries);
    estimateCaseFileSize(caseId).then((estimate) => setCaseFileSizeSoFar(estimate.totalBytes));
  }, [caseId]);

  // Task 2.5: names already used in this case, offered as the tenant
  // types. Any other name is accepted as typed.
  const knownCounterparties = useMemo(
    () =>
      [...new Set(existingEntries.flatMap((e) => (e.counterparty ? [e.counterparty] : [])))].sort(
        (a, b) => a.localeCompare(b, "de"),
      ),
    [existingEntries],
  );

  // photo-room: rooms already used in this case -- measured, aired or
  // photographed -- offered on every room field, so one room keeps one
  // spelling. Any other room is accepted as typed.
  const knownRooms = useMemo(
    () =>
      [
        ...new Set(
          existingEntries.flatMap((e) =>
            [e.measurement?.room, e.ventilation?.room, e.room].filter((r): r is string => !!r?.trim()),
          ),
        ),
      ].sort((a, b) => a.localeCompare(b, "de")),
    [existingEntries],
  );

  // Task 2.6: every entry, newest first -- the only place in this build
  // a tenant sees their own history, so nothing is left out for age.
  const history = useMemo(
    () => [...existingEntries].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    [existingEntries],
  );

  async function handleFilesSelected(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const files = Array.from(e.target.files ?? []);
    // Cleared so choosing the same file again still fires onChange.
    e.target.value = "";
    const processed: ProcessedAttachment[] = [];
    if (fileRule === "none") return;
    setFilesRemovedNotice(null);
    for (const file of files) {
      try {
        processed.push(await processAttachmentFile(file, fileRule));
      } catch (err) {
        setError(describeError(err, t.fileProcessingFailed));
        return;
      }
    }
    setPendingFiles((prev) => [...prev, ...processed]);
  }

  // Design D5: a change of type drops chosen files the new type does not
  // take, and says how many -- rather than keeping files the tenant may
  // have no visible field left to see, or dropping them silently.
  function changeType(next: EntryType) {
    setType(next);
    const kept = pendingFiles.filter((f) => takesFile(fileRuleFor(next), f));
    const removed = pendingFiles.length - kept.length;
    setPendingFiles(kept);
    setFilesRemovedNotice(
      removed > 0 ? t.filesRemoved(removed, t.types[next], fileRuleFor(next) === "images") : null,
    );
  }

  const pendingBytes = pendingFiles.reduce((sum, f) => sum + f.data.length, 0);
  // task 7.3: the actual case file doesn't exist to check yet (section
  // 9) -- this is the same estimate section 9 will use, applied live as
  // attachments accumulate rather than only at export time.
  const wouldExceedCaseFileWarning = caseFileSizeSoFar + pendingBytes > CASE_FILE_WARNING_BYTES;

  function refuseMissingCounterparty() {
    setCounterpartyError(true);
    setError(de.refusals.counterpartyMissing);
    counterpartyRef.current?.focus();
  }

  // journal/spec.md (photo-room): refused with the reason, the field marked
  // and focused, as for a message without a counterparty.
  function refuseMissingPhotoRoom() {
    setPhotoRoomError(true);
    setError(de.refusals.photoRoomMissing);
    photoRoomRef.current?.focus();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    // Task 2.4: refused here with the reason, the field marked and
    // focused, rather than left to the browser's own empty-field bubble.
    if (kind === "communication" && !counterparty.trim()) {
      refuseMissingCounterparty();
      return;
    }
    if (kind === "attachment" && !photoRoom.trim()) {
      refuseMissingPhotoRoom();
      return;
    }

    try {
      const baseInput = {
        caseId,
        kind,
        occurredAt: new Date(occurredAt).toISOString(),
        text,
        followUpOn: followUpOn || undefined,
        ...(kind === "measurement" && {
          measurement: {
            tempC: Number(tempC),
            humidityPct: Number(humidityPct),
            room: measurementRoom,
          },
        }),
        ...(kind === "ventilation" && {
          ventilation: { room: ventilationRoom, durationMin: Number(durationMin) },
        }),
        ...(kind === "communication" && { direction: directionOf(type), counterparty }),
        ...(kind === "attachment" && { room: photoRoom.trim() }),
        ...(kind === "correction" && { correctsEntryId }),
      };

      // Only files the type takes are ever saved with it (evidence-
      // capture/spec.md) -- gated on the type's rule, not on whether any
      // files happen to be pending, since Entry.attachmentIds and
      // Attachment aren't kind-restricted in the store.
      const filesToSave = pendingFiles.filter((f) => takesFile(fileRule, f));
      const entry =
        filesToSave.length > 0
          ? (await addEntryWithAttachments(baseInput, filesToSave)).entry
          : await addEntry({ ...baseInput, attachmentIds: [] });

      if (obligationId) {
        await satisfyObligation(obligationId, entry.id); // task 6.5
      }
      await writeBackIfPossible(caseId); // task 10.1: silently, after every entry
      router.push(routes.home);
    } catch (err) {
      // the edge case table's (docs/product-brief.md §7.8) "storage quota exceeded mid-save": the transaction in
      // addEntry/addEntryWithAttachments already guarantees nothing
      // partial was written -- this only has to say so and name an
      // actual remedy.
      if (isQuotaExceededError(err)) {
        setError(t.quotaExceeded);
        return;
      }
      if (err instanceof InvariantViolationError && err.code === "counterpartyMissing") {
        refuseMissingCounterparty();
        return;
      }
      if (err instanceof InvariantViolationError && err.code === "photoRoomMissing") {
        refuseMissingPhotoRoom();
        return;
      }
      setError(describeError(err, t.saveFailed));
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
      <form onSubmit={submit} className={`${cardVariants()} flex flex-col gap-3`}>
        <fieldset className="flex flex-col gap-2">
          <legend className="font-heading mb-2 text-lg font-semibold">{t.typeLegend}</legend>
          {/* Still one radio per type, shown as chips: the checked one lights up. */}
            <div className="flex flex-wrap gap-2">
            {ENTRY_TYPES.map((option) => (
              <label
                key={option}
                className="border-input bg-input/30 has-checked:border-accent has-checked:bg-accent/15 has-checked:text-foreground has-focus-visible:ring-ring/50 flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-base font-medium has-checked:shadow-[0_0_16px_-6px_var(--accent)] has-focus-visible:ring-3"
              >
                <input
                  type="radio"
                  className="size-4 accent-[var(--accent)]"
                  name="entryType"
                  checked={type === option}
                  onChange={() => changeType(option)}
                />
                {t.types[option]}
              </label>
          ))}
          </div>
        </fieldset>
        {/* Here rather than by the file field: the new type may have none. */}
        {filesRemovedNotice && (
          <p role="status" className="text-sm">
            {filesRemovedNotice}
          </p>
        )}

        <label htmlFor="occurredAt">{t.occurredAtLabel}</label>
        <Input
          id="occurredAt"
          type="datetime-local"
          required
          max={toLocalDateTimeInputValue(new Date())}
          value={occurredAt}
          onChange={(e) => setOccurredAt(e.target.value)}
        />

        {/* Same place for every type (task 2.2): the one field they all share. */}
        <label htmlFor="text">{t.textLabel}</label>
        <textarea
          id="text"
          className="border-input bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 min-h-28 rounded-xl border px-3.5 py-2.5 outline-none backdrop-blur-md focus-visible:ring-3"
          maxLength={4000}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        {kind === "measurement" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="room">{t.roomLabel}</label>
            <Input
              id="room"
              list="known-rooms"
              required
              value={measurementRoom}
              onChange={(e) => setMeasurementRoom(e.target.value)}
            />
            <label htmlFor="tempC">{t.temperatureLabel}</label>
            <Input
              id="tempC"
              type="number"
              step="0.1"
              min={-20}
              max={60}
              required
              value={tempC}
              onChange={(e) => setTempC(e.target.value)}
            />
            <label htmlFor="humidityPct">{t.humidityLabel}</label>
            <Input
              id="humidityPct"
              type="number"
              min={0}
              max={100}
              step={1}
              required
              value={humidityPct}
              onChange={(e) => setHumidityPct(e.target.value)}
            />
          </div>
        )}

        {kind === "ventilation" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="ventRoom">{t.roomLabel}</label>
            <Input
              id="ventRoom"
              list="known-rooms"
              required
              value={ventilationRoom}
              onChange={(e) => setVentilationRoom(e.target.value)}
            />
            <label htmlFor="durationMin">{t.durationLabel}</label>
            <Input
              id="durationMin"
              type="number"
              min={1}
              max={240}
              step={1}
              required
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
            />
          </div>
        )}

        {kind === "communication" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="counterparty">{t.counterpartyLabel}</label>
            <p id="counterparty-hint" className="text-muted-foreground text-sm">
              {type === "incoming" ? t.counterpartyHintIncoming : t.counterpartyHintOutgoing}
            </p>
            <Input
              ref={counterpartyRef}
              id="counterparty"
              maxLength={120}
              list="known-counterparties"
              aria-describedby="counterparty-hint"
              aria-invalid={counterpartyError || undefined}
              value={counterparty}
              onChange={(e) => {
                setCounterparty(e.target.value);
                // Clears the moment a name is entered (task 2.4).
                if (counterpartyError && e.target.value.trim()) {
                  setCounterpartyError(false);
                  setError(null);
                }
              }}
            />
            <datalist id="known-counterparties">
              {knownCounterparties.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
        )}

        {kind === "correction" && (
          <fieldset className="flex flex-col gap-2">
            <legend>{t.correctionPickerLabel}</legend>
            {history.length === 0 && (
              <p className="text-muted-foreground text-sm">{t.correctionPickerEmpty}</p>
            )}
            <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto">
              {history.map((entry) => (
                <li key={entry.id}>
                  <label className="flex min-h-6 items-start gap-2 py-0.5 text-sm">
                    <input
                      type="radio"
                      name="correctsEntryId"
                      required
                      checked={correctsEntryId === entry.id}
                      onChange={() => setCorrectsEntryId(entry.id)}
                    />
                    <span>
                      {t.correctionPickerItem(
                        formatDateTime(entry.occurredAt),
                        t.types[typeOf(entry)],
                        openingWords(entry.text),
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}

        {kind === "attachment" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="photoRoom">{t.roomLabel}</label>
            <Input
              ref={photoRoomRef}
              id="photoRoom"
              maxLength={80}
              list="known-rooms"
              aria-invalid={photoRoomError || undefined}
              value={photoRoom}
              onChange={(e) => {
                setPhotoRoom(e.target.value);
                // Clears the moment a room is entered, as the counterparty does.
                if (photoRoomError && e.target.value.trim()) {
                  setPhotoRoomError(false);
                  setError(null);
                }
              }}
            />
          </div>
        )}
        <datalist id="known-rooms">
          {knownRooms.map((room) => (
            <option key={room} value={room} />
          ))}
        </datalist>

        {fileRule !== "none" && (
          <div className="flex flex-col gap-2">
            <NonEvidentialNotice />
            <p id="files-label">
              {fileRule === "images" ? t.filesLabelPhoto : t.filesLabelDocuments}
            </p>
            {/* The browser's own file field reads as plain text on the
                dark theme, so a visible button opens the hidden input
                (evidence-capture/spec.md; same as OpenCaseFileButton). */}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              aria-describedby="files-label"
              onClick={() => fileInputRef.current?.click()}
            >
              {t.chooseFiles}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptAttributeFor(type)}
              multiple
              className="hidden"
              // No `capture` attribute: whatever an OS's own file
              // picker offers (camera roll, "take photo", browse) is
              // its UI, not an in-app one, and this never calls
              // getUserMedia -- evidence-capture/spec.md's "SHALL NOT
              // request camera access" (task 7.1).
              onChange={handleFilesSelected}
            />
            {pendingFiles.length > 0 && <p className="text-sm">{t.filesReady(pendingFiles.length)}</p>}
            {wouldExceedCaseFileWarning && (
              <p role="alert" className="text-sm">
                {t.caseFileSizeWarning}
              </p>
            )}
          </div>
        )}

        <label htmlFor="followUpOn">{t.followUpLabel}</label>
        <Input
          id="followUpOn"
          type="date"
          value={followUpOn}
          onChange={(e) => setFollowUpOn(e.target.value)}
        />

        {/* Save stays in reach of one thumb, however long the form runs. */}
        <div data-foot-bar className="glass sticky bottom-3 z-30 -mx-2 mt-2 rounded-full border-0 p-1">
          <Button type="submit" size="pill">
            {t.save}
          </Button>
        </div>
      </form>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </main>
  );
}

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Whether a chosen, already processed file is one the rule takes. */
function takesFile(rule: FileRule, file: ProcessedAttachment): boolean {
  if (rule === "documents") return true;
  if (rule === "images") return file.mimeType.startsWith("image/");
  return false;
}
