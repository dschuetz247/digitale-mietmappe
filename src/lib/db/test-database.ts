import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";

// Any fixed number works; it only has to be the same in every test file.
const MIGRATION_LOCK = 20260928;

/**
 * Whether the Postgres contract tests run. Locally they usually don't,
 * since there's no TEST_DATABASE_URL. CI always provides one (see
 * .github/workflows/ci.yml), so there a missing URL fails loudly
 * instead of quietly skipping those tests.
 */
export function hasTestDatabase(): boolean {
  if (process.env.TEST_DATABASE_URL) return true;
  if (process.env.CI) {
    throw new Error("TEST_DATABASE_URL is not set in CI, so the Postgres store tests would not run.");
  }
  return false;
}

/** A pool on TEST_DATABASE_URL with supabase/migrations applied. */
export async function connectTestDatabase(): Promise<Pool> {
  const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  const dir = path.join(process.cwd(), "supabase", "migrations");
  const client = await pool.connect();
  try {
    // Test files run in parallel workers, and concurrent `create table
    // if not exists` on one table can still collide in Postgres.
    await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK]);
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      await client.query(readFileSync(path.join(dir, file), "utf8"));
    }
  } finally {
    await client.query("select pg_advisory_unlock($1)", [MIGRATION_LOCK]);
    client.release();
  }
  return pool;
}
