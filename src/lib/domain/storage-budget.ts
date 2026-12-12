import { getDb } from "./db";

/**
 * the edge case table's (docs/product-brief.md §7.8) "storage quota exceeded mid-save" and platform-storage/spec.md's
 * own budget ("SHALL warn when working-copy usage reaches 150MB of a
 * 200MB budget"). Distinct from attachments/case-file-size.ts's 50MB
 * warning: that one estimates the *exported HTML file* a tenant is
 * about to produce; this one estimates what's already sitting in
 * IndexedDB, which is what actually runs into a real browser storage
 * quota. Attachment payloads (inlined base64) are the only contributor
 * large enough to matter -- entry text tops out at 4000 characters.
 */

export const WORKING_COPY_WARNING_BYTES = 150 * 1024 * 1024;
export const WORKING_COPY_QUOTA_BYTES = 200 * 1024 * 1024;

export interface WorkingCopyUsageEstimate {
  totalBytes: number;
  exceedsWarningThreshold: boolean;
}

export async function estimateWorkingCopyUsage(): Promise<WorkingCopyUsageEstimate> {
  const attachments = await getDb().attachments.toArray();
  const totalBytes = attachments.reduce((sum, a) => sum + a.data.length, 0);
  return { totalBytes, exceedsWarningThreshold: totalBytes > WORKING_COPY_WARNING_BYTES };
}

/** True for the DOMException IndexedDB throws when a write exceeds the browser's storage quota. */
export function isQuotaExceededError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "QuotaExceededError";
}
