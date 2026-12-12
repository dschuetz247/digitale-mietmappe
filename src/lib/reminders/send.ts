import { sendTransactionalEmail } from "@/lib/email";
import { de } from "@/lib/strings/de";
import { reminderStore, type ReminderStore } from "./store";

/**
 * The daily sender (reminders/spec.md, task 11.1): one identical
 * message to every opted-in participant at their chosen time,
 * invariant to whether anything is outstanding -- this module has no
 * way to know that anyway, since it never receives a case, an
 * obligation or a due date (task 11.3).
 *
 * There is no cron inside this codebase (D3: no service worker, plain
 * web app) -- something external has to call `sendDueReminders` once
 * for each relevant tick, the same kind of infrastructure decision as
 * task 1.3's email provider. `dailySendTime` is compared in UTC
 * because no per-tenant timezone is stored anywhere in this build
 * (the sign-in page's own opt-in step always sends "08:00" today);
 * flagged here rather than silently assumed away.
 *
 * "At most one message a day" per spec is not separately tracked here
 * (no lastSent field -- reminders/spec.md's store shape is
 * `{email, optedIn, dailySendTime}` and nothing else, task 11.3): it
 * holds as long as whatever external scheduler calls this does so at
 * most once per matching minute, which is the same assumption most
 * time-of-day schedulers make. Worth the caller double-checking their
 * own invocation cadence rather than something this function can
 * enforce without exceeding what the store is allowed to hold.
 */

const REMINDER_SUBJECT = de.mail.reminderSubject;
const REMINDER_TEXT = de.mail.reminderBody;

function currentUtcHHmm(now: Date): string {
  const hh = String(now.getUTCHours()).padStart(2, "0");
  const mm = String(now.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function unsubscribeUrl(email: string): string {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return `${base}/api/reminders/unsubscribe?email=${encodeURIComponent(email)}`;
}

export interface SendDueRemindersResult {
  sent: string[];
  failed: string[];
}

/**
 * One participant's mail provider hiccup (or, in local dev, no
 * provider configured at all -- task 1.3) SHALL NOT stop the rest of
 * today's participants from getting theirs: each send is attempted
 * independently, and a failure is recorded rather than thrown, so one
 * bad address can't silently swallow everyone due in the same tick.
 */
export async function sendDueReminders(
  now: Date = new Date(),
  store: ReminderStore = reminderStore,
): Promise<SendDueRemindersResult> {
  const nowHHmm = currentUtcHHmm(now);
  const due = (await store.listOptedIn()).filter((p) => p.dailySendTime === nowHHmm);

  const sent: string[] = [];
  const failed: string[] = [];
  for (const participant of due) {
    try {
      await sendTransactionalEmail({
        to: participant.email,
        subject: REMINDER_SUBJECT,
        text: REMINDER_TEXT,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl(participant.email)}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      sent.push(participant.email);
    } catch {
      failed.push(participant.email);
    }
  }
  return { sent, failed };
}
