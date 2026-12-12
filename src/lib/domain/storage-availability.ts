/**
 * platform-storage/spec.md (task 2.4): detect IndexedDB unavailability
 * -- including private browsing, where some browsers leave `indexedDB`
 * defined but fail on open or on the first write rather than being
 * absent outright -- and let the caller block with an explicit message.
 * Falling back to an in-memory store is deliberately not an option:
 * that would silently break "written after every entry without the
 * tenant acting" (task 2.3), and the tenant would only discover it the
 * next time the tab closes.
 */

const PROBE_DB_NAME = "__mieter-buddy-availability-probe__";

export async function isIndexedDBAvailable(): Promise<boolean> {
  if (typeof indexedDB === "undefined") {
    return false;
  }

  try {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(PROBE_DB_NAME, 1);

      request.onupgradeneeded = () => {
        request.result.createObjectStore("probe", { keyPath: "id" });
      };

      request.onerror = () => reject(request.error ?? new Error("indexedDB.open failed"));

      request.onsuccess = () => {
        const database = request.result;
        try {
          const tx = database.transaction("probe", "readwrite");
          tx.objectStore("probe").put({ id: 1 });
          tx.oncomplete = () => {
            database.close();
            resolve();
          };
          tx.onerror = () => {
            database.close();
            reject(tx.error ?? new Error("probe write failed"));
          };
        } catch (error) {
          database.close();
          reject(error);
        }
      };
    });
    return true;
  } catch {
    return false;
  } finally {
    // Best-effort cleanup; failure to delete the probe database isn't
    // itself a reason to report unavailability.
    try {
      indexedDB.deleteDatabase(PROBE_DB_NAME);
    } catch {
      // ignore
    }
  }
}
