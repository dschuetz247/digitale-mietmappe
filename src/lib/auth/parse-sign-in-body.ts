import type { SignInRequestCodeBody } from "@/lib/backend-types";
import { de } from "@/lib/strings/de";

export type ParsedSignInBody =
  | { ok: true; email: SignInRequestCodeBody["email"] }
  | { ok: false; error: string };

// Deliberately lenient: something@something.tld, no whitespace. Whether
// an address really exists is answered by the code arriving, not here --
// a strict check would only lock out tenants with unusual addresses.
const PLAUSIBLE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks the sign-in request at the boundary, before any work is done. */
export function parseSignInBody(raw: unknown): ParsedSignInBody {
  const email = (raw as Partial<SignInRequestCodeBody> | null)?.email;
  if (typeof email !== "string" || email === "") {
    return { ok: false, error: de.signIn.emailMissing };
  }
  if (!PLAUSIBLE_EMAIL.test(email)) {
    return { ok: false, error: de.signIn.emailInvalid };
  }
  return { ok: true, email };
}
