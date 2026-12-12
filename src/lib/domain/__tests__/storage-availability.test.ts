import { isIndexedDBAvailable } from "@/lib/domain/storage-availability";

describe("isIndexedDBAvailable", () => {
  it("resolves true when IndexedDB works (fake-indexeddb, as in every other test here)", async () => {
    await expect(isIndexedDBAvailable()).resolves.toBe(true);
  });

  it("resolves false when indexedDB is undefined (old Safari private mode)", async () => {
    const original = globalThis.indexedDB;
    // @ts-expect-error -- simulating absence, which is exactly what
    // some private-browsing implementations do
    delete globalThis.indexedDB;

    try {
      await expect(isIndexedDBAvailable()).resolves.toBe(false);
    } finally {
      globalThis.indexedDB = original;
    }
  });

  it("resolves false when opening a database throws", async () => {
    const original = globalThis.indexedDB.open;
    globalThis.indexedDB.open = () => {
      throw new Error("simulated: blocked in private browsing");
    };

    try {
      await expect(isIndexedDBAvailable()).resolves.toBe(false);
    } finally {
      globalThis.indexedDB.open = original;
    }
  });
});
