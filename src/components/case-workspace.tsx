"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cardVariants } from "@/components/ui/card";
import {
  createCase,
  forgetWorkingCopy,
  getWorkingCopySummary,
  replaceCase,
  startWorkingCopy,
  type WorkingCopySummary,
} from "@/lib/domain/store";
import { getBehindStatus, type BehindStatus } from "@/lib/case-file/file-link";
import { estimateWorkingCopyUsage } from "@/lib/domain/storage-budget";
import {
  PLAYBOOK_VERSION,
  RULE_SET_VERSION,
  isPlaybookVersionBundled,
  isRuleSetVersionBundled,
} from "@/lib/rules/load";
import { DemoKeepNotice } from "@/components/demo-keep-notice";
import { DueList } from "@/components/due-list";
import { OverviewCard } from "@/components/overview-card";
import { TodayBadge } from "@/components/today-badge";
import { ExportCaseFileButton, OpenCaseFileButton } from "@/components/case-file-actions";
import type { ReminderPreferenceBody } from "@/lib/backend-types";
import type { DefectType } from "@/lib/domain/types";
import { de } from "@/lib/strings/de";
import { deviceTimeZone } from "@/lib/rules/zoned-time";
import { useAppMode } from "@/components/app-mode";
import { describeError } from "@/lib/strings/describe-error";

/**
 * Section 5's case start/forget flow, section 8's due list (DueList),
 * section 9's export/open, and section 10's behind-by indicator
 * (getBehindStatus), together making up the home screen. Every string
 * comes from the string resource.
 */

const t = de.home;

function behindStatusText(status: BehindStatus): string {
  return t.fileBehind(status.entriesBehind, status.daysBehind);
}

export function CaseWorkspace() {
  const { demo } = useAppMode();
  const [summary, setSummary] = useState<WorkingCopySummary | undefined | "loading">("loading");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setSummary(await getWorkingCopySummary());
  }

  // Application start: recompute the working copy against today before
  // anything shows its obligations (obligations-engine/spec.md, C81).
  useEffect(() => {
    let cancelled = false;
    startWorkingCopy().then((s) => {
      if (!cancelled) setSummary(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (summary === "loading") return null;

  // The demo layout loads its case before rendering; a demo is never offered a new one.
  if (!summary && demo) return <p className="px-4 py-6">{de.demo.preparing}</p>;

  if (!summary) {
    return (
      <StartCaseForm
        onError={setError}
        error={error}
        onCreated={async (input) => {
          await createCase(input);
          await refresh();
        }}
        onRestored={refresh}
      />
    );
  }

  return (
    <ExistingCase
      summary={summary}
      onReplace={async (input) => {
        await replaceCase(input);
        await refresh();
      }}
      onForgotten={async () => {
        await forgetWorkingCopy();
        await signOut({ redirectTo: "/sign-in" }); // "the working copy and the pairing" (5.3)
      }}
      onRestored={refresh}
    />
  );
}

/**
 * The three fields that identify a case (name, room, when noticed),
 * shared between starting a fresh case and the "start a new case
 * while one is open" replacement flow (case-management/spec.md's 5.2)
 * -- both need exactly the same inputs, just a different submit label
 * and a warning shown above them in the second case.
 */
function CaseIdentityFields({
  name,
  setName,
  roomOrLocation,
  setRoomOrLocation,
  noticedOn,
  setNoticedOn,
  idPrefix,
}: {
  name: string;
  setName: (v: string) => void;
  roomOrLocation: string;
  setRoomOrLocation: (v: string) => void;
  noticedOn: string;
  setNoticedOn: (v: string) => void;
  idPrefix: string;
}) {
  return (
    <>
      <label htmlFor={`${idPrefix}-name`}>{t.caseNameLabel}</label>
      <Input
        id={`${idPrefix}-name`}
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      {/* damp_mould is the only selectable type in this build
          (case-management/spec.md); the others are shown, not offered,
          so adding one later is a UI change, not a data migration. */}
      <fieldset className="flex flex-col gap-1">
        <legend>{t.defectTypeLegend}</legend>
        {(Object.keys(t.defectTypes) as DefectType[]).map((type) => (
          <label key={type} className="flex items-center gap-2">
            <input
              type="radio"
              name={`${idPrefix}-defectType`}
              value={type}
              checked={type === "damp_mould"}
              disabled={type !== "damp_mould"}
              readOnly
            />
            {t.defectTypes[type]}
          </label>
        ))}
      </fieldset>

      <label htmlFor={`${idPrefix}-location`}>{t.locationLabel}</label>
      <Input
        id={`${idPrefix}-location`}
        required
        value={roomOrLocation}
        onChange={(e) => setRoomOrLocation(e.target.value)}
      />

      <label htmlFor={`${idPrefix}-noticedOn`}>{t.noticedOnLabel}</label>
      <Input
        id={`${idPrefix}-noticedOn`}
        type="date"
        required
        max={new Date().toISOString().slice(0, 10)}
        value={noticedOn}
        onChange={(e) => setNoticedOn(e.target.value)}
      />
    </>
  );
}

function StartCaseForm({
  onCreated,
  error,
  onError,
  onRestored,
}: {
  onCreated: (input: Parameters<typeof createCase>[0]) => Promise<void>;
  error: string | null;
  onError: (message: string | null) => void;
  onRestored: () => void;
}) {
  const [name, setName] = useState("");
  const [roomOrLocation, setRoomOrLocation] = useState("");
  const [noticedOn, setNoticedOn] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    onError(null);
    try {
      await onCreated({
        name,
        defectType: "damp_mould",
        roomOrLocation,
        noticedOn,
        ruleSetVersion: RULE_SET_VERSION,
        playbookVersion: PLAYBOOK_VERSION,
        timeZone: deviceTimeZone(), // pinned for the life of the case (C80)
      });
    } catch (err) {
      onError(describeError(err, t.caseCreateFailed));
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
      <form onSubmit={submit} className={`${cardVariants()} flex flex-col gap-3`}>
        <CaseIdentityFields
          idPrefix="new"
          name={name}
          setName={setName}
          roomOrLocation={roomOrLocation}
          setRoomOrLocation={setRoomOrLocation}
          noticedOn={noticedOn}
          setNoticedOn={setNoticedOn}
        />
        <Button type="submit" size="pill">
          {t.startCase}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      <p className="text-muted-foreground text-sm">{t.or}</p>
      <OpenCaseFileButton onRestored={onRestored} />
    </main>
  );
}

/**
 * Task 5.2: "warning before replacement and showing how far the
 * current file is behind" -- shown before the current working copy is
 * discarded (replaceCase clears it entirely; export-backup/spec.md's
 * "SHALL NOT merge" applies here just as it does to opening a file).
 */
function ReplaceCasePanel({
  currentCaseName,
  behindStatus,
  onReplace,
  onCancel,
}: {
  currentCaseName: string;
  behindStatus: BehindStatus | undefined;
  onReplace: (input: Parameters<typeof createCase>[0]) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [roomOrLocation, setRoomOrLocation] = useState("");
  const [noticedOn, setNoticedOn] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await onReplace({
        name,
        defectType: "damp_mould",
        roomOrLocation,
        noticedOn,
        ruleSetVersion: RULE_SET_VERSION,
        playbookVersion: PLAYBOOK_VERSION,
        timeZone: deviceTimeZone(), // pinned for the life of the case (C80)
      });
    } catch (err) {
      setError(describeError(err, t.caseCreateFailed));
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <p className="text-sm">
        {t.replaceWarning(currentCaseName)}{" "}
        {behindStatus ? behindStatusText(behindStatus) : t.fileCurrent}
      </p>
      <CaseIdentityFields
        idPrefix="replace"
        name={name}
        setName={setName}
        roomOrLocation={roomOrLocation}
        setRoomOrLocation={setRoomOrLocation}
        noticedOn={noticedOn}
        setNoticedOn={setNoticedOn}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="destructive">
          {t.replace}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          {de.common.cancel}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </form>
  );
}

/**
 * One of the two erasures behind a typed confirmation (tasks 5.1, 5.2).
 * Each states what it does and what it leaves alone, and each has its
 * own word to type, so neither can be confirmed by habit as the other.
 */
function TypedConfirmation({
  explanation,
  prompt,
  word,
  confirmLabel,
  onConfirm,
  onCancel,
  error,
}: {
  explanation: string;
  prompt: string;
  word: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  error?: string | null;
}) {
  const [typed, setTyped] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">{explanation}</p>
      <label className="text-sm">
        {prompt}
        <Input value={typed} onChange={(e) => setTyped(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <Button variant="destructive" disabled={typed !== word} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          {de.common.cancel}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Unsubscribe-and-erase from inside the app (reminders/spec.md, task
 * 5.1): deletes the address the reminder service holds and ends the
 * pairing. The working copy is not touched -- after pairing again the
 * case is still here, and it can be exported meanwhile. Removing the
 * opt-in is how the reminder route deletes a stored address; the
 * address itself comes from the session, never from this request.
 */
async function eraseAddressAndUnpair(): Promise<void> {
  const body: ReminderPreferenceBody = { optedIn: false };
  const res = await fetch("/api/reminders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`erase failed: ${res.status}`);
  await signOut({ redirectTo: "/sign-in" });
}

type Panel = "none" | "replace" | "forget" | "erase";

function ExistingCase({
  summary,
  onReplace,
  onForgotten,
  onRestored,
}: {
  summary: WorkingCopySummary;
  onReplace: (input: Parameters<typeof createCase>[0]) => Promise<void>;
  onForgotten: () => Promise<void>;
  onRestored: () => void;
}) {
  const router = useRouter();
  const { demo, routes } = useAppMode();
  const [panel, setPanel] = useState<Panel>("none");
  const [eraseError, setEraseError] = useState<string | null>(null);
  const [behindStatus, setBehindStatus] = useState<BehindStatus | undefined>();
  const [usageWarning, setUsageWarning] = useState(false);

  // A case pinned to a rule-set or playbook version this application
  // does not carry is never re-derived against the bundled one
  // (obligations-engine/spec.md) -- it is shown as not continuable.
  const unsupportedVersion = !isRuleSetVersionBundled(summary.case.ruleSetVersion)
    ? summary.case.ruleSetVersion
    : !isPlaybookVersionBundled(summary.case.playbookVersion)
      ? summary.case.playbookVersion
      : undefined;

  async function refreshBehindStatus() {
    setBehindStatus(
      await getBehindStatus(summary.case.id, summary.entryCount, summary.case.createdAt),
    );
  }

  useEffect(() => {
    let cancelled = false;
    getBehindStatus(summary.case.id, summary.entryCount, summary.case.createdAt).then((s) => {
      if (!cancelled) setBehindStatus(s);
    });
    return () => {
      cancelled = true;
    };
  }, [summary]);

  useEffect(() => {
    let cancelled = false;
    estimateWorkingCopyUsage().then((estimate) => {
      if (!cancelled) setUsageWarning(estimate.exceedsWarningThreshold);
    });
    return () => {
      cancelled = true;
    };
  }, [summary]);

  async function handleErase() {
    setEraseError(null);
    try {
      await eraseAddressAndUnpair();
    } catch {
      setEraseError(t.eraseFailed);
    }
  }

  return (
    // pb-32: room for the fixed foot bar, so nothing ends up beneath it.
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pt-6 pb-32">
      <div className="flex flex-col gap-1">
        <h1 className="text-gradient text-3xl leading-tight font-bold">{summary.case.name}</h1>
        <p className="text-muted-foreground tabular-nums">{t.entryCount(summary.entryCount)}</p>
      </div>

      {behindStatus && (
        <p role="status" className="glass-solid rounded-2xl px-4 py-3 text-sm">
          {behindStatusText(behindStatus)}
        </p>
      )}

      {usageWarning && (
        <p role="alert" className="glass-solid border-status-gap/60 rounded-2xl px-4 py-3 text-sm">
          {t.storageWarning}
        </p>
      )}

      {summary.case.clockInconsistent && (
        <p role="alert" className="glass-solid border-status-gap/60 rounded-2xl px-4 py-3 text-sm">
          {t.clockWarning}
        </p>
      )}

      {unsupportedVersion ? (
        <p role="alert" className="glass-solid border-status-gap/60 rounded-2xl px-4 py-3 text-sm">
          {t.versionNotBundled(unsupportedVersion)}
        </p>
      ) : (
        <>
          <TodayBadge />
          {/* One column: the overview sits as close to the first due card as
              the cards sit to each other (status-colours-and-density). */}
          <div className="flex flex-col gap-2">
            <OverviewCard caseRecord={summary.case} />
            <DueList caseRecord={summary.case} />
          </div>
        </>
      )}

      {panel === "none" && !unsupportedVersion && (
        // The primary action, fixed to the foot of the screen so it is in
        // reach of one thumb however far the list runs (aurora-glass-redesign).
        <div data-foot-bar className="glass fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto w-full max-w-sm px-4 py-3">
            <Button size="pill" onClick={() => router.push(routes.newEntry)}>
              {t.addEntry}
            </Button>
          </div>
        </div>
      )}

      {panel === "none" && (
        <div className="flex flex-col gap-2">
          {!unsupportedVersion && (
            <ExportCaseFileButton caseId={summary.case.id} onSaved={refreshBehindStatus} />
          )}
          {demo ? (
            // demo-mode/spec.md: the demo shows a case and cannot keep one.
            <DemoKeepNotice />
          ) : (
            <>
              <OpenCaseFileButton onRestored={onRestored} />
              <Button variant="outline" onClick={() => setPanel("replace")}>
                {t.startNewCase}
              </Button>
              <Button variant="outline" onClick={() => setPanel("forget")}>
                {t.forgetDevice}
              </Button>
              <Button variant="outline" onClick={() => setPanel("erase")}>
                {t.eraseAddress}
              </Button>
            </>
          )}
        </div>
      )}

      {panel === "replace" && (
        <ReplaceCasePanel
          currentCaseName={summary.case.name}
          behindStatus={behindStatus}
          onReplace={async (input) => {
            await onReplace(input);
            setPanel("none");
          }}
          onCancel={() => setPanel("none")}
        />
      )}

      {panel === "forget" && (
        <TypedConfirmation
          explanation={t.forgetExplanation}
          prompt={t.forgetConfirmPrompt}
          word={t.forgetConfirmWord}
          confirmLabel={t.forgetConfirm}
          onConfirm={onForgotten}
          onCancel={() => setPanel("none")}
        />
      )}

      {panel === "erase" && (
        <TypedConfirmation
          explanation={t.eraseExplanation}
          prompt={t.eraseConfirmPrompt}
          word={t.eraseConfirmWord}
          confirmLabel={t.eraseConfirm}
          onConfirm={handleErase}
          onCancel={() => {
            setEraseError(null);
            setPanel("none");
          }}
          error={eraseError}
        />
      )}
    </main>
  );
}
