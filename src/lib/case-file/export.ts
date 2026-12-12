import {
  getCase,
  listAttachmentsForCase,
  listEntriesForCase,
  listObligationsForCase,
} from "@/lib/domain/store";
import { caseFileName, generateCaseFileHtml } from "./render";
import { DEMO_DB_PREFIX, getDb } from "@/lib/domain/db";

export async function buildCaseFileForCase(
  caseId: string,
  today: Date = new Date(),
): Promise<{ html: string; fileName: string; entryCount: number }> {
  const caseRecord = await getCase(caseId);
  if (!caseRecord) {
    throw new Error(`No case "${caseId}"`);
  }
  const [entries, attachments, obligations] = await Promise.all([
    listEntriesForCase(caseId),
    listAttachmentsForCase(caseId),
    listObligationsForCase(caseId),
  ]);
  // A file exported from a demo database is a demo file, whichever
  // screen asked for it -- decided by where the case lives, not by a flag
  // a caller could forget (demo-mode, C75).
  const demo = getDb().name.startsWith(DEMO_DB_PREFIX);
  return {
    html: generateCaseFileHtml({ case: caseRecord, entries, attachments, obligations, today, demo }),
    fileName: caseFileName(caseRecord, today, demo),
    entryCount: entries.length,
  };
}
