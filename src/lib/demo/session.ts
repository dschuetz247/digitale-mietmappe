import { DEMO_DB_PREFIX, releaseDatabase } from "@/lib/domain/db";

/**
 * A demo's life is its tab's (demo-mode/spec.md, C75). Its identity is a
 * marker in `sessionStorage`, which the browser discards with the tab;
 * its liveness is a Web Lock named after its database, which the
 * browser releases when the tab closes. A page gets no dependable moment
 * to run code at close, so a closed demo's database is deleted at the
 * next load instead, by `sweepClosedDemos` -- which deletes only
 * databases no live tab holds, so a load in one tab never deletes
 * another tab's open demo.
 */

const MARKER_KEY = "mieter-buddy-demo-id";

export function demoDatabaseName(id: string): string {
  return `${DEMO_DB_PREFIX}${id}`;
}

/** This tab's demo id, if a demo is running in it. */
export function currentDemoId(): string | null {
  try {
    return window.sessionStorage.getItem(MARKER_KEY);
  } catch {
    return null;
  }
}

/** Starts a demo in this tab: a fresh id, remembered for the tab only. */
export function beginDemo(): string {
  const id = crypto.randomUUID();
  window.sessionStorage.setItem(MARKER_KEY, id);
  return id;
}

/**
 * Holds the demo's lock for the life of the page. The returned function
 * releases it early, when the demo is ended.
 */
export function holdDemoLock(name: string): () => void {
  if (!("locks" in navigator)) return () => {};
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  navigator.locks.request(name, () => held).catch(() => {});
  return release;
}

/**
 * Deletes every demo database no live tab holds, except this tab's own
 * (whose lock may not have been granted yet on this load). Does nothing
 * where the browser cannot list databases or report held locks -- a
 * demo left on disk is better than an open one deleted.
 */
export async function sweepClosedDemos(): Promise<string[]> {
  if (typeof indexedDB === "undefined" || typeof indexedDB.databases !== "function") return [];
  if (!("locks" in navigator)) return [];

  const own = currentDemoId();
  const ownName = own ? demoDatabaseName(own) : undefined;
  const [databases, locks] = await Promise.all([indexedDB.databases(), navigator.locks.query()]);
  const held = new Set((locks.held ?? []).map((l) => l.name));

  const closed = databases
    .map((d) => d.name)
    .filter((name): name is string => !!name && name.startsWith(DEMO_DB_PREFIX))
    .filter((name) => name !== ownName && !held.has(name));
  await Promise.all(closed.map(deleteDatabase));
  return closed;
}

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}

/**
 * Ends this tab's demo: releases its lock, closes and deletes its
 * database, and forgets the marker. If deletion is blocked by another
 * connection, the next load's sweep deletes it.
 */
export async function endDemo(releaseLock: () => void): Promise<void> {
  const id = currentDemoId();
  releaseLock();
  releaseDatabase();
  if (id) await deleteDatabase(demoDatabaseName(id));
  try {
    window.sessionStorage.removeItem(MARKER_KEY);
  } catch {
    // Storage already gone -- nothing left to forget.
  }
}
