import { getPool, shouldUsePostgres } from "@/lib/db/postgres";
import { defaultCodeStoreLimits, type CodeStoreLimits } from "./code-limits";
import { PostgresCodeStore } from "./postgres-code-store";

/**
 * The backend's own tiny store (D7/D8): short-lived sign-in codes, and
 * nothing else -- no case content, no per-case schedule, ever reaches
 * this. Two implementations of one interface: PostgresCodeStore for any
 * deployment, and InMemoryCodeStore for local development and tests
 * when no DATABASE_URL is set. The in-memory one forgets every code on
 * restart and isn't shared between server instances, which is why
 * production refuses to fall back to it (see shouldUsePostgres).
 *
 * Both limits below live on the code itself and vanish with it, so
 * they add no state beyond "short-lived sign-in codes": no per-address
 * or per-IP history outlasts the code.
 */

export interface CodeStore {
  /**
   * Saves a new code for this email, replacing any previous one --
   * unless an unexpired code was issued for it less than the resend
   * cooldown ago, in which case nothing changes and this returns false.
   */
  save(email: string, code: string, expiresAt: Date): Promise<boolean>;
  /**
   * Consumes (single-use) the code if it matches and hasn't expired.
   * Every attempt counts against the code, and once it has had the
   * maximum number it is refused even with the right digits, until a
   * new code replaces it. Returns whether it was valid -- deliberately
   * not more specific than that, so a caller can't distinguish "wrong
   * code" from "locked" from "unknown address" (platform-storage/spec.md:
   * "refused ... without revealing whether the address is known").
   */
  verifyAndConsume(email: string, code: string): Promise<boolean>;
}

interface StoredCode {
  code: string;
  expiresAt: Date;
  issuedAt: Date;
  attempts: number;
}

export class InMemoryCodeStore implements CodeStore {
  private codes = new Map<string, StoredCode>();

  constructor(private readonly limits: CodeStoreLimits = defaultCodeStoreLimits) {}

  async save(email: string, code: string, expiresAt: Date): Promise<boolean> {
    const key = email.toLowerCase();
    const now = Date.now();
    const existing = this.codes.get(key);
    if (
      existing &&
      existing.expiresAt.getTime() >= now &&
      now - existing.issuedAt.getTime() < this.limits.resendCooldownMs
    ) {
      return false;
    }
    this.codes.set(key, { code, expiresAt, issuedAt: new Date(now), attempts: 0 });
    return true;
  }

  async verifyAndConsume(email: string, code: string): Promise<boolean> {
    const key = email.toLowerCase();
    const stored = this.codes.get(key);
    if (!stored) return false;
    if (stored.expiresAt.getTime() < Date.now()) return false;
    if (stored.attempts >= this.limits.maxAttempts) return false;

    stored.attempts += 1;
    // A typo doesn't burn the code outright -- it spends one of its
    // attempts, and the real code stays usable until they run out.
    if (stored.code !== code) return false;

    // Consumed only on an actual match, so it can't be replayed.
    this.codes.delete(key);
    return true;
  }
}

let resolved: CodeStore | undefined;

function resolveCodeStore(): CodeStore {
  if (!resolved) {
    if (shouldUsePostgres()) {
      const secret = process.env.AUTH_SECRET;
      if (!secret) {
        throw new Error("AUTH_SECRET is not set. It also keys the stored sign-in code hashes.");
      }
      resolved = new PostgresCodeStore(getPool(), secret);
    } else {
      resolved = new InMemoryCodeStore();
    }
  }
  return resolved;
}

// Chosen on first use, not at import: `next build` imports route
// modules without the runtime environment, and the choice depends on it.
export const codeStore: CodeStore = {
  save: (email, code, expiresAt) => resolveCodeStore().save(email, code, expiresAt),
  verifyAndConsume: (email, code) => resolveCodeStore().verifyAndConsume(email, code),
};
