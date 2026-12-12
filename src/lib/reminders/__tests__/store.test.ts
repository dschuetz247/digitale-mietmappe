/** @jest-environment node */
import type { Pool } from "pg";
import { connectTestDatabase, hasTestDatabase } from "@/lib/db/test-database";
import { PostgresReminderStore } from "@/lib/reminders/postgres-reminder-store";
import { InMemoryReminderStore, type ReminderStore } from "@/lib/reminders/store";

let pool: Pool | undefined;

beforeAll(async () => {
  if (hasTestDatabase()) pool = await connectTestDatabase();
});

afterAll(async () => {
  await pool?.end();
});

const implementations: Array<[string, () => Promise<ReminderStore>]> = [
  ["InMemoryReminderStore", async () => new InMemoryReminderStore()],
];
if (hasTestDatabase()) {
  implementations.push([
    "PostgresReminderStore",
    async () => {
      await pool!.query("truncate reminder_preferences");
      return new PostgresReminderStore(pool!);
    },
  ]);
}

describe.each(implementations)("%s (task 11.3)", (_name, makeStore) => {
  let store: ReminderStore;

  beforeEach(async () => {
    store = await makeStore();
  });

  it("stores only email, optedIn and dailySendTime -- nothing an obligation, due date or defect type could occupy", async () => {
    await store.upsert({ email: "tenant@example.com", optedIn: true, dailySendTime: "08:00" });

    const [record] = await store.listOptedIn();
    expect(Object.keys(record).sort()).toEqual(["dailySendTime", "email", "optedIn"]);
  });

  it("two participants with very different cases differ only by address, chosen time and opt-in state", async () => {
    // Nothing about either "case" -- there is no such concept reachable
    // from this store at all -- can be expressed here in the first
    // place; the two upserts below are literally all the module lets
    // a caller say about a participant.
    await store.upsert({ email: "damp-case@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.upsert({ email: "heating-case@example.com", optedIn: true, dailySendTime: "20:00" });

    const records = await store.listOptedIn();
    expect(records).toHaveLength(2);
    for (const record of records) {
      expect(Object.keys(record).sort()).toEqual(["dailySendTime", "email", "optedIn"]);
    }
  });

  it("is case-insensitive on the address", async () => {
    await store.upsert({ email: "Tenant@Example.com", optedIn: true, dailySendTime: "08:00" });
    await store.remove("tenant@example.com");

    expect(await store.listOptedIn()).toEqual([]);
  });

  it("a later upsert for the same address replaces the earlier preference, not adds to it", async () => {
    await store.upsert({ email: "tenant@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.upsert({ email: "tenant@example.com", optedIn: true, dailySendTime: "20:00" });

    const records = await store.listOptedIn();
    expect(records).toHaveLength(1);
    expect(records[0].dailySendTime).toBe("20:00");
  });

  it("lists only participants who are opted in", async () => {
    await store.upsert({ email: "in@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.upsert({ email: "out@example.com", optedIn: false, dailySendTime: "08:00" });

    expect((await store.listOptedIn()).map((p) => p.email)).toEqual(["in@example.com"]);
  });

  it("task 11.2: removing an address deletes it -- it no longer appears among opted-in participants", async () => {
    await store.upsert({ email: "tenant@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.remove("tenant@example.com");

    expect(await store.listOptedIn()).toEqual([]);
  });

  it("removing an address that was never stored is not an error", async () => {
    await expect(store.remove("nobody@example.com")).resolves.toBeUndefined();
  });
});

(hasTestDatabase() ? describe : describe.skip)("the backend database (task 11.3, by inspection)", () => {
  it("holds exactly two tables: the sign-in codes and the reminder preferences", async () => {
    const { rows } = await pool!.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    expect(rows.map((r) => r.table_name)).toEqual(["reminder_preferences", "sign_in_codes"]);
  });

  it("gives reminder preferences exactly the three spec'd fields as columns", async () => {
    const { rows } = await pool!.query<{ column_name: string }>(
      "select column_name from information_schema.columns where table_name = 'reminder_preferences' order by column_name",
    );
    expect(rows.map((r) => r.column_name)).toEqual(["daily_send_time", "email", "opted_in"]);
  });

  it("rejects a send time that isn't HH:MM at the database, not just in the route", async () => {
    await expect(
      pool!.query(
        "insert into reminder_preferences (email, opted_in, daily_send_time) values ('x@example.com', true, '8am')",
      ),
    ).rejects.toThrow(/check constraint/);
  });
});
