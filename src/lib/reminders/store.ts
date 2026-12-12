import { getPool, shouldUsePostgres } from "@/lib/db/postgres";
import { PostgresReminderStore } from "./postgres-reminder-store";

/**
 * The backend's other tiny store (reminders/spec.md: "Hold an address
 * and a send time, and nothing else"). Same arrangement as
 * auth/code-store.ts: PostgresReminderStore for any deployment,
 * InMemoryReminderStore for local development and tests when no
 * DATABASE_URL is set.
 *
 * The type itself is the task 11.3 guarantee, not just a convention:
 * there is no field here an obligation, a due date, a schedule or a
 * defect type could occupy even by accident.
 */

export interface ReminderPreference {
  email: string;
  optedIn: boolean;
  dailySendTime: string; // "HH:MM", compared in UTC -- see send.ts
}

export interface ReminderStore {
  /** Overwrites any previous preference for this email. */
  upsert(pref: ReminderPreference): Promise<void>;
  /** Task 11.2: one-click unsubscribe. Idempotent -- removing an address that isn't there is not an error. */
  remove(email: string): Promise<void>;
  listOptedIn(): Promise<ReminderPreference[]>;
}

export class InMemoryReminderStore implements ReminderStore {
  private prefs = new Map<string, ReminderPreference>();

  async upsert(pref: ReminderPreference): Promise<void> {
    const email = pref.email.toLowerCase();
    this.prefs.set(email, { ...pref, email });
  }

  async remove(email: string): Promise<void> {
    this.prefs.delete(email.toLowerCase());
  }

  async listOptedIn(): Promise<ReminderPreference[]> {
    return [...this.prefs.values()].filter((p) => p.optedIn);
  }
}

let resolved: ReminderStore | undefined;

function resolveReminderStore(): ReminderStore {
  resolved ??= shouldUsePostgres()
    ? new PostgresReminderStore(getPool())
    : new InMemoryReminderStore();
  return resolved;
}

// Chosen on first use, for the same reason as codeStore.
export const reminderStore: ReminderStore = {
  upsert: (pref) => resolveReminderStore().upsert(pref),
  remove: (email) => resolveReminderStore().remove(email),
  listOptedIn: () => resolveReminderStore().listOptedIn(),
};
