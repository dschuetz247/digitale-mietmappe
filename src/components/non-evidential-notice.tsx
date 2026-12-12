import { de } from "@/lib/strings/de";

/**
 * "A fixed notice wherever an attachment is added and in every case
 * file... cannot be dismissed permanently" (evidence-capture/spec.md,
 * task 7.2). Deliberately has no close/dismiss control at all -- that's
 * what makes it un-dismissable, not a suppressed-but-reappearing state
 * to manage.
 */
export function NonEvidentialNotice() {
  return (
    <p role="note" className="text-muted-foreground border-l-2 pl-3 text-xs">
      {de.notices.attachment}
    </p>
  );
}
