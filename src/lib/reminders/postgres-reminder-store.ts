import type { Pool } from "pg";
import type { ReminderPreference, ReminderStore } from "./store";

interface ReminderRow {
  email: string;
  opted_in: boolean;
  daily_send_time: string;
}

/**
 * The reminder store on Postgres (design.md D8). Same semantics as
 * InMemoryReminderStore, checked by the shared contract tests. The
 * table's columns are exactly the three fields of ReminderPreference,
 * which is task 11.3's guarantee carried into the schema.
 */
export class PostgresReminderStore implements ReminderStore {
  constructor(private readonly pool: Pool) {}

  async upsert(pref: ReminderPreference): Promise<void> {
    await this.pool.query(
      `insert into reminder_preferences (email, opted_in, daily_send_time) values ($1, $2, $3)
       on conflict (email) do update
         set opted_in = excluded.opted_in, daily_send_time = excluded.daily_send_time`,
      [pref.email.toLowerCase(), pref.optedIn, pref.dailySendTime],
    );
  }

  async remove(email: string): Promise<void> {
    await this.pool.query("delete from reminder_preferences where email = $1", [
      email.toLowerCase(),
    ]);
  }

  async listOptedIn(): Promise<ReminderPreference[]> {
    const result = await this.pool.query<ReminderRow>(
      "select email, opted_in, daily_send_time from reminder_preferences where opted_in",
    );
    return result.rows.map((row) => ({
      email: row.email,
      optedIn: row.opted_in,
      dailySendTime: row.daily_send_time,
    }));
  }
}
