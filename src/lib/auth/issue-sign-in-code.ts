import type { CodeStore } from "@/lib/auth/code-store";
import { CODE_TTL_MINUTES, generateSixDigitCode } from "@/lib/auth/generate-code";
import type { SendTransactionalEmailInput } from "@/lib/email";
import { de } from "@/lib/strings/de";

export type IssueSignInCodeOutcome =
  | { status: "sent" }
  | { status: "cooldown" }
  | { status: "send-failed"; error: unknown };

export interface IssueSignInCodeDeps {
  codeStore: Pick<CodeStore, "save">;
  sendEmail: (input: SendTransactionalEmailInput) => Promise<void>;
}

/**
 * Makes a sign-in code, saves it and mails it. Takes the store and the
 * mailer as inputs so it can be exercised without a database or a mail
 * provider; the route decides what each outcome means over HTTP.
 */
export async function issueSignInCode(
  email: string,
  { codeStore, sendEmail }: IssueSignInCodeDeps,
): Promise<IssueSignInCodeOutcome> {
  const code = generateSixDigitCode();
  const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);
  const issued = await codeStore.save(email, code, expiresAt);
  if (!issued) return { status: "cooldown" };

  try {
    await sendEmail({
      to: email,
      subject: de.mail.codeSubject,
      text: de.mail.codeBody(code, CODE_TTL_MINUTES),
    });
  } catch (error) {
    return { status: "send-failed", error };
  }
  return { status: "sent" };
}
