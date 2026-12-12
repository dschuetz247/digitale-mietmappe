import { NextResponse } from "next/server";
import { codeStore } from "@/lib/auth/code-store";
import { issueSignInCode } from "@/lib/auth/issue-sign-in-code";
import { parseSignInBody } from "@/lib/auth/parse-sign-in-body";
import { sendTransactionalEmail } from "@/lib/email";
import { de } from "@/lib/strings/de";

/**
 * Requests a sign-in code (platform-storage/spec.md). Verifying it is
 * a separate step, handled by NextAuth's own credentials callback --
 * see src/auth.ts -- not this route.
 *
 * "Refused without revealing whether the address is known" (task 4.1):
 * this endpoint always returns the same 200, whether or not sending the
 * email actually succeeds for reasons that would leak that information.
 * A hard failure to send (task 1.3's deliverability dependency) is
 * still reported, since the tenant needs to know they won't receive
 * anything -- but not in a way that distinguishes "bad address" from
 * "provider is down".
 *
 * The same holds for the resend cooldown: a request for an address
 * that was sent a code under RESEND_COOLDOWN_SECONDS ago sends nothing,
 * but answers exactly as if it had. Saying "wait" would tell anyone
 * that someone has just tried to sign in with that address. The
 * earlier code is still valid, and the sign-in page holds back its own
 * button for the same cooldown, so a tenant doesn't hit this silently.
 *
 * The per-address cooldown can't stop one client sending a code to
 * each of many addresses. That limit is per IP, in Vercel's firewall in
 * front of this route (scripts/vercel-firewall-sign-in-rate-limit.sh),
 * so an over-limit request never reaches this code.
 */
export async function POST(request: Request) {
  // Unreadable JSON is treated like a missing body: a clear 400, not a 500.
  const parsed = parseSignInBody(await request.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { email } = parsed;

  const outcome = await issueSignInCode(email, {
    codeStore,
    sendEmail: sendTransactionalEmail,
  });

  if (outcome.status === "send-failed") {
    // The cause goes to the server log so a failure can be diagnosed;
    // never the address -- the backend keeps nothing about the tenant.
    console.error("[sign-in] sending the code failed", {
      reason: outcome.error instanceof Error ? outcome.error.message : String(outcome.error),
    });
    // task 4.4 territory at the network layer, task 1.3 at the
    // provider layer -- either way the tenant needs to know sending
    // failed, without a message that reveals whether the address itself
    // was the problem.
    return NextResponse.json(
      { error: de.signIn.codeSendFailed },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
