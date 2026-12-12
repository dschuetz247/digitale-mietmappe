import Dexie, { type EntityTable } from "dexie";
import type { Attachment, Case, Entry, Obligation } from "./types";

/**
 * Tracks how far the tenant's own saved file is behind the working
 * copy (platform-storage/spec.md's write-back requirement, tasks
 * 10.1/10.2) -- never part of the case file itself
 * (case-file/types.ts's CaseFileBundle), since a FileSystemFileHandle
 * isn't something a saved document could carry and isn't case content.
 * One row per working copy; store.ts clears it in the same
 * transaction whenever the working copy itself is replaced, restored
 * or forgotten, so a stale handle can never be written to on a
 * different case's behalf.
 */
export interface FileLink {
  caseId: string;
  entryCountAtSave: number;
  savedAt: string; // ISO
  handle?: FileSystemFileHandle; // desktop Chromium only; absent elsewhere
}

/**
 * The working copy (platform-storage/spec.md: "Two stores, each with
 * one job"). Written after every entry without the tenant acting
 * (task 2.3) -- Dexie/IndexedDB persists across reloads and closed tabs
 * on its own; task 2.3 is about calling `add` synchronously as part of
 * saving an entry, not a separate flush step.
 *
 * This class is intentionally NOT exported from the package's public
 * surface (see store.ts) -- every read and write outside this file
 * goes through the store layer, which is what actually enforces the
 * four invariants from docs/product-brief.md §7.3. Reaching
 * for `db.entries.update(...)` directly would bypass them silently.
 */
export class MieterBuddyDB extends Dexie {
  cases!: EntityTable<Case, "id">;
  entries!: EntityTable<Entry, "id">;
  attachments!: EntityTable<Attachment, "id">;
  obligations!: EntityTable<Obligation, "id">;
  fileLinks!: EntityTable<FileLink, "caseId">;

  constructor(name = "mieter-buddy") {
    super(name);
    this.version(1).stores({
      // Indexes beyond the primary key follow the queries the store
      // actually makes; at pilot scale correctness doesn't
      // depend on them, but they're close to free to declare.
      cases: "id, state",
      entries: "id, caseId, occurredAt",
      attachments: "id, caseId, entryId",
      obligations: "id, caseId, state, dueOn",
    });
    this.version(2).stores({
      fileLinks: "caseId",
    });
  }
}

/** The working copy's database -- the real case, on a paired device. */
export const WORKING_COPY_DB = "mieter-buddy";

/** Every demo database starts with this; the rest is the tab's own id (demo-mode, C75). */
export const DEMO_DB_PREFIX = "mieter-buddy-demo-";

let active: MieterBuddyDB | undefined;

/**
 * Chooses the database this page load reads and writes -- the working
 * copy under the paired layout, the tab's demo database under the demo
 * layout (add-demo-mode). Called once per page load by the layout,
 * before any screen touches the store; choosing the one already active
 * is a no-op.
 */
export function selectDatabase(name: string): MieterBuddyDB {
  if (active?.name !== name) {
    active?.close();
    active = new MieterBuddyDB(name);
  }
  return active;
}

/**
 * The database chosen for this page load. Throws when no layout has
 * chosen one, rather than falling back to either -- a demo page must
 * never reach the working copy by default, and the working copy must
 * never be written to a demo database by accident.
 */
export function getDb(): MieterBuddyDB {
  if (!active) {
    throw new Error("No database selected for this page -- a layout must call selectDatabase() first");
  }
  return active;
}

/** Closes and forgets the chosen database, e.g. before deleting a demo's. */
export function releaseDatabase(): void {
  active?.close();
  active = undefined;
}
