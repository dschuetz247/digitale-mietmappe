import { Resend } from "resend";

/**
 * The one email channel this build has: the sign-in code and the daily
 * reminder nudge (reminders/spec.md — "deliverability is a hard
 * dependency... mail landing in spam locks the tenant out entirely").
 * Both call sendTransactionalEmail(); neither carries case content.
 *
 * Requires RESEND_API_KEY and EMAIL_FROM in the environment. See
 * .env.example. The domain behind EMAIL_FROM must have SPF, DKIM and
 * DMARC configured with the provider before a real send is trustworthy
 * — that configuration is external to this codebase (task 1.3) and
 * cannot be verified by running code alone.
 */

let client: Resend | null = null;

function getClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error(
      "RESEND_API_KEY is not set. See .env.example — a transactional " +
        "email provider is a build dependency here, not an optional extra: " +
        "the sign-in code shares this channel.",
    );
  }
  if (!client) {
    client = new Resend(apiKey);
  }
  return client;
}

export interface SendTransactionalEmailInput {
  to: string;
  subject: string;
  text: string;
  // The daily nudge's one-click unsubscribe (reminders/spec.md) rides
  // in List-Unsubscribe/List-Unsubscribe-Post here, not in `text` --
  // the link is per-participant, but the spec requires the body itself
  // to be byte-identical for everyone (task 11.1).
  headers?: Record<string, string>;
}

export async function sendTransactionalEmail({
  to,
  subject,
  text,
  headers,
}: SendTransactionalEmailInput): Promise<void> {
  // Local development only: with no provider configured, print the mail
  // to the dev server's console instead of failing, so the sign-in code
  // can be read there and the app used end to end. Never in production
  // or tests -- there a missing provider is the build dependency it is.
  if (process.env.NODE_ENV === "development" && !process.env.RESEND_API_KEY) {
    console.info(
      `[dev mail — not sent] to: ${to}\nsubject: ${subject}\n\n${text}\n[/dev mail]`,
    );
    return;
  }

  const from = process.env.EMAIL_FROM;
  if (!from) {
    throw new Error("EMAIL_FROM is not set. See .env.example.");
  }

  const { error } = await getClient().emails.send({ from, to, subject, text, headers });
  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}
