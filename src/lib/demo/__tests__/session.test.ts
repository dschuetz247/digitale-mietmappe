import { sweepClosedDemos, demoDatabaseName, beginDemo, currentDemoId } from "@/lib/demo/session";
import { MieterBuddyDB, WORKING_COPY_DB } from "@/lib/domain/db";

/** add-demo-mode, task 1.4: only demos no live tab holds are deleted. */

async function createDb(name: string) {
  const db = new MieterBuddyDB(name);
  await db.open();
  db.close();
}

async function names(): Promise<string[]> {
  return (await indexedDB.databases()).map((d) => d.name!).sort();
}

function mockLocks(held: string[]) {
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: { query: async () => ({ held: held.map((name) => ({ name })), pending: [] }), request: () => Promise.resolve() },
  });
}

describe("sweepClosedDemos (task 1.4)", () => {
  beforeEach(async () => {
    for (const n of await names()) indexedDB.deleteDatabase(n);
    window.sessionStorage.clear();
  });

  afterEach(() => {
    // Leave jsdom as it was: no Web Locks.
    delete (navigator as unknown as Record<string, unknown>).locks;
  });

  it("deletes a closed tab's demo, keeps a demo another tab holds, and never touches the working copy", async () => {
    await createDb(WORKING_COPY_DB);
    await createDb(demoDatabaseName("closed"));
    await createDb(demoDatabaseName("open-elsewhere"));
    mockLocks([demoDatabaseName("open-elsewhere")]);

    const deleted = await sweepClosedDemos();

    expect(deleted).toEqual([demoDatabaseName("closed")]);
    expect(await names()).toEqual([WORKING_COPY_DB, demoDatabaseName("open-elsewhere")].sort());
  });

  it("keeps this tab's own demo even before its lock is granted", async () => {
    const own = beginDemo();
    expect(currentDemoId()).toBe(own);
    await createDb(demoDatabaseName(own));
    mockLocks([]);

    expect(await sweepClosedDemos()).toEqual([]);
  });

  it("deletes nothing where the browser cannot report held locks", async () => {
    await createDb(demoDatabaseName("unknown"));
    expect(await sweepClosedDemos()).toEqual([]);
    expect(await names()).toContain(demoDatabaseName("unknown"));
  });
});
