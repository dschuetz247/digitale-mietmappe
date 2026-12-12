import { createHmac } from "node:crypto";
import type { Pool } from "pg";
import { defaultCodeStoreLimits, type CodeStoreLimits } from "./code-limits";
import type { CodeStore } from "./code-store";

/**
 * The sign-in code store on Postgres (design.md D8), with the same
 * semantics as InMemoryCodeStore -- the shared contract tests run
 * against both.
 *
 * Codes are stored as an HMAC, never in plain text: a live code is a
 * credential for its ten minutes, and this table is visible in the
 * Supabase dashboard and its backups. A plain hash wouldn't do -- with
 * only a million possible codes, one is found by trying them all. The
 * HMAC key is derived from AUTH_SECRET for this one purpose, so it
 * isn't the same key NextAuth uses to protect sessions.
 */
export class PostgresCodeStore implements CodeStore {
  private readonly key: Buffer;

  constructor(
    private readonly pool: Pool,
    secret: string,
    private readonly limits: CodeStoreLimits = defaultCodeStoreLimits,
  ) {
    this.key = createHmac("sha256", secret).update("mieter-buddy sign-in codes").digest();
  }

  private hash(email: string, code: string): string {
    return createHmac("sha256", this.key).update(`${email}\n${code}`).digest("hex");
  }

  async save(email: string, code: string, expiresAt: Date): Promise<boolean> {
    const key = email.toLowerCase();
    const now = new Date();
    // An expired row keeps an address for no remaining purpose, so
    // clear those out whenever a new code is saved.
    await this.pool.query("delete from sign_in_codes where expires_at < $1", [now]);
    // The cooldown check is part of the upsert, so two simultaneous
    // requests for one address can't both issue a code: the second
    // finds the first's row and its update is skipped.
    const result = await this.pool.query(
      `insert into sign_in_codes (email, code_hash, expires_at, issued_at, attempts)
       values ($1, $2, $3, $4, 0)
       on conflict (email) do update
         set code_hash = excluded.code_hash, expires_at = excluded.expires_at,
             issued_at = excluded.issued_at, attempts = 0
         where sign_in_codes.expires_at < $4 or sign_in_codes.issued_at <= $5`,
      [key, this.hash(key, code), expiresAt, now, new Date(now.getTime() - this.limits.resendCooldownMs)],
    );
    return result.rowCount === 1;
  }

  async verifyAndConsume(email: string, code: string): Promise<boolean> {
    const key = email.toLowerCase();
    const codeHash = this.hash(key, code);
    // Spend an attempt before comparing, in one statement: the row lock
    // makes simultaneous guesses take turns, and each re-checks the
    // count, so a burst of parallel requests still gets no more than
    // the limit compared. Comparing first and counting after would let
    // every request in the burst be compared against a count of zero.
    const attempt = await this.pool.query<{ matches: boolean }>(
      `update sign_in_codes set attempts = attempts + 1
       where email = $1 and expires_at >= $2 and attempts < $3
       returning code_hash = $4 as matches`,
      [key, new Date(), this.limits.maxAttempts, codeHash],
    );
    if (!attempt.rows[0]?.matches) return false;

    // Consuming is a separate delete, so of two simultaneous correct
    // attempts only the one that removes the row succeeds.
    const consumed = await this.pool.query(
      "delete from sign_in_codes where email = $1 and code_hash = $2",
      [key, codeHash],
    );
    return consumed.rowCount === 1;
  }
}
