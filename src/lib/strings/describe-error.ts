import { InvariantViolationError } from "@/lib/domain/store";
import { UnsupportedVersionError } from "@/lib/rules/load";
import { CaseFileRefusedError } from "@/lib/case-file/parse";
import { FileTooLargeError, UnsupportedFileTypeError } from "@/lib/attachments/process-file";
import { de } from "./de";

/**
 * The one way a caught error becomes text on a screen. A store refusal
 * is looked up by its code, never shown in the store's own words; the
 * reader's and the attachment checks' refusals already carry their
 * German text from the resource; anything else is a fault the tenant
 * did not cause and gets the fallback.
 */
export function describeError(err: unknown, fallback: string = de.common.genericError): string {
  if (err instanceof InvariantViolationError) {
    return err.code ? de.refusals[err.code] : fallback;
  }
  if (err instanceof UnsupportedVersionError) {
    return de.refusals.versionNotBundled;
  }
  if (
    err instanceof CaseFileRefusedError ||
    err instanceof FileTooLargeError ||
    err instanceof UnsupportedFileTypeError
  ) {
    return err.message;
  }
  return fallback;
}
