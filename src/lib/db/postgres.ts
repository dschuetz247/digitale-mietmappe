import { Pool } from "pg";

let pool: Pool | undefined;

/**
 * One pool per server instance, created on first use. On Vercel every
 * function instance gets its own pool, so DATABASE_URL should point at
 * Supabase's transaction-mode pooler (port 6543) rather than a direct
 * database connection, or concurrent instances exhaust the database's
 * connection limit.
 */
export function getPool(): Pool {
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
}

/**
 * Whether the backend store is Postgres. Without DATABASE_URL,
 * development and tests use the in-memory stores. In production that
 * would be a silent failure: serverless instances don't share or keep
 * memory, so a sign-in code saved by one request is gone for the next,
 * and nobody can sign in. So production refuses to start the store
 * instead.
 */
export function shouldUsePostgres(): boolean {
  if (process.env.DATABASE_URL) return true;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "DATABASE_URL is not set. Production needs the Postgres store -- " +
        "the in-memory one loses sign-in codes between serverless invocations. " +
        "See .env.example.",
    );
  }
  return false;
}
