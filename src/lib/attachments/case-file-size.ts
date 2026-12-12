import { getDb } from "@/lib/domain/db";

/**
 * "Warn when the case file would exceed 50MB and name the largest
 * entries" (evidence-capture/spec.md, task 7.3). The actual case file
 * writer is section 9's job and doesn't exist yet, so this is an
 * estimate against the dominant contributor -- attachment payloads,
 * inlined as base64 -- rather than a byte-perfect prediction of the
 * eventual HTML output. Section 9 should call this before generating
 * the file for real, and can refine the estimate once the actual
 * template overhead is known.
 */

export const CASE_FILE_WARNING_BYTES = 50 * 1024 * 1024; // 50MB

export interface EntrySizeContribution {
  entryId: string;
  bytes: number;
}

export interface CaseFileSizeEstimate {
  totalBytes: number;
  exceedsWarningThreshold: boolean;
  largestEntries: EntrySizeContribution[];
}

export async function estimateCaseFileSize(
  caseId: string,
  topN = 5,
): Promise<CaseFileSizeEstimate> {
  const attachments = await getDb().attachments.where("caseId").equals(caseId).toArray();

  const byEntry = new Map<string, number>();
  for (const attachment of attachments) {
    byEntry.set(attachment.entryId, (byEntry.get(attachment.entryId) ?? 0) + attachment.data.length);
  }

  const contributions: EntrySizeContribution[] = Array.from(byEntry.entries())
    .map(([entryId, bytes]) => ({ entryId, bytes }))
    .sort((a, b) => b.bytes - a.bytes);

  const totalBytes = contributions.reduce((sum, c) => sum + c.bytes, 0);

  return {
    totalBytes,
    exceedsWarningThreshold: totalBytes > CASE_FILE_WARNING_BYTES,
    largestEntries: contributions.slice(0, topN),
  };
}
