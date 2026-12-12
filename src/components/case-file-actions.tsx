"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { buildCaseFileForCase } from "@/lib/case-file/export";
import { recordFileLink } from "@/lib/case-file/file-link";
import { CaseFileRefusedError, parseCaseFileHtml } from "@/lib/case-file/parse";
import type { CaseFileBundle } from "@/lib/case-file/types";
import { getWorkingCopySummary, openCaseFile, type WorkingCopySummary } from "@/lib/domain/store";
import { de } from "@/lib/strings/de";
import { describeError } from "@/lib/strings/describe-error";
import { formatDateTime } from "@/lib/strings/format";

const t = de.caseFileActions;

/**
 * Export (task 9.1) and open (9.3, 9.4) for the case file. Split into
 * two components rather than one, since opening a file has to be
 * offered even with no working copy at all yet
 * (starting a case and opening a case file are the app's only two
 * entry points before any case exists) --
 * ExportCaseFileButton necessarily assumes one exists, OpenCaseFileButton
 * doesn't.
 */

export function ExportCaseFileButton({
  caseId,
  onSaved,
}: {
  caseId: string;
  onSaved?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setError(null);
    try {
      const { html, fileName, entryCount } = await buildCaseFileForCase(caseId);

      // task 10.1: where the browser can hold a write handle, use it --
      // this is also the only way the handle is ever obtained, since
      // opening a file via <input type="file"> never yields one.
      if (typeof showSaveFilePicker === "function") {
        try {
          const handle = await showSaveFilePicker({
            suggestedName: fileName,
            types: [{ description: t.pickerDescription, accept: { "text/html": [".html"] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(html);
          await writable.close();
          await recordFileLink(caseId, entryCount, new Date(), handle);
          onSaved?.();
          return;
        } catch (err) {
          // The tenant cancelling the picker is not a failed export --
          // just do nothing, the same as declining a download would be.
          if (err instanceof DOMException && err.name === "AbortError") return;
          throw err;
        }
      }

      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      await recordFileLink(caseId, entryCount, new Date());
      onSaved?.();
    } catch (err) {
      setError(describeError(err, t.exportFailed));
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <Button variant="outline" onClick={handleExport}>
        {t.export}
      </Button>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

export function OpenCaseFileButton({ onRestored }: { onRestored: () => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingChoice, setPendingChoice] = useState<{
    bundle: CaseFileBundle;
    current: WorkingCopySummary;
  } | null>(null);

  async function handleFileChosen(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-choosing the same file later
    if (!file) return;

    const text = await file.text();
    let bundle: CaseFileBundle;
    try {
      bundle = parseCaseFileHtml(text);
    } catch (err) {
      // task 9.3: refused with a reason, working copy untouched.
      setError(err instanceof CaseFileRefusedError ? err.message : describeError(err, t.openFailed));
      return;
    }

    const current = await getWorkingCopySummary();
    if (current) {
      // task 9.4: never merge silently -- always let the tenant choose
      // when a working copy already exists, same case or not.
      setPendingChoice({ bundle, current });
      return;
    }

    await openCaseFile(bundle); // restores, then recomputes against today (C81)
    onRestored();
  }

  async function confirmReplace() {
    if (!pendingChoice) return;
    await openCaseFile(pendingChoice.bundle);
    setPendingChoice(null);
    onRestored();
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
        {t.open}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".html,text/html"
        className="hidden"
        onChange={handleFileChosen}
      />

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      {pendingChoice && (
        <div className="flex flex-col gap-2 rounded-md border p-3 text-sm">
          <p>{t.replaceHeading}</p>
          <p>
            {t.current(
              pendingChoice.current.case.name,
              de.home.entryCount(pendingChoice.current.entryCount),
              pendingChoice.current.lastEntryAt && formatDateTime(pendingChoice.current.lastEntryAt),
            )}
          </p>
          <p>{t.fromFile(pendingChoice.bundle.case.name, de.home.entryCount(pendingChoice.bundle.entryCount))}</p>
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" onClick={confirmReplace}>
              {t.openAndReplace}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPendingChoice(null)}>
              {de.common.cancel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
