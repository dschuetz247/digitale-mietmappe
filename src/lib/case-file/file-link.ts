import { getDb, type FileLink } from "@/lib/domain/db";
import { listEntriesForCase } from "@/lib/domain/store";
import { buildCaseFileForCase } from "./export";

/**
 * Task 10.1/10.2: write the file back where the browser allows it, and
 * say how far behind it is everywhere else (platform-storage/spec.md).
 * The FileLink itself lives in getDb().ts; this module is what reads and
 * advances it.
 */

export async function recordFileLink(
  caseId: string,
  entryCountAtSave: number,
  today: Date,
  handle?: FileSystemFileHandle,
): Promise<void> {
  await getDb().fileLinks.put({ caseId, entryCountAtSave, savedAt: today.toISOString(), handle });
}

/**
 * Called after every entry is added (task 10.1: "silently after every
 * entry"). A no-op, not an error, whenever there's no held handle --
 * every mobile browser, Safari and Firefox on any platform, or desktop
 * Chromium before the tenant has ever saved via showSaveFilePicker --
 * which is exactly what leaves the file behind for getBehindStatus to
 * report. Also a no-op if permission on the handle isn't already
 * granted: this runs with no user gesture of its own, and Chromium
 * won't silently escalate to "granted" without one, so a revoked or
 * expired grant is treated the same as no handle at all rather than
 * surfaced as an error.
 */
export async function writeBackIfPossible(caseId: string, today: Date = new Date()): Promise<boolean> {
  const link = await getDb().fileLinks.get(caseId);
  if (!link?.handle) return false;

  try {
    const permission = await link.handle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") return false;

    const { html } = await buildCaseFileForCase(caseId, today);
    const writable = await link.handle.createWritable();
    await writable.write(html);
    await writable.close();

    const entries = await listEntriesForCase(caseId);
    await getDb().fileLinks.put({
      ...link,
      entryCountAtSave: entries.length,
      savedAt: today.toISOString(),
    });
    return true;
  } catch {
    // Handle revoked, file moved/deleted, disk full, etc. -- the
    // write-back is silent on success, so it stays silent on failure
    // too; getBehindStatus (not an error toast) is what carries the
    // news to the tenant.
    return false;
  }
}

export interface BehindStatus {
  entriesBehind: number;
  daysBehind: number;
}

/**
 * `fallbackSinceIso` anchors "days behind" when no file has ever been
 * saved for this working copy yet (a brand-new case, or one just
 * forgotten-and-restarted) -- there is no savedAt to measure from, but
 * entries can still be genuinely unsaved for days, so the case's own
 * `createdAt` is what the caller passes.
 */
export async function getBehindStatus(
  caseId: string,
  currentEntryCount: number,
  fallbackSinceIso: string,
  today: Date = new Date(),
): Promise<BehindStatus | undefined> {
  const link = await getDb().fileLinks.get(caseId);
  const entryCountAtSave = link?.entryCountAtSave ?? 0;
  const entriesBehind = currentEntryCount - entryCountAtSave;
  if (entriesBehind <= 0) return undefined;

  const since = new Date(link?.savedAt ?? fallbackSinceIso);
  const daysBehind = Math.max(
    0,
    Math.floor((today.getTime() - since.getTime()) / (24 * 60 * 60 * 1000)),
  );
  return { entriesBehind, daysBehind };
}

export type { FileLink };
