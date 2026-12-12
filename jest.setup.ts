// jsdom's test environment doesn't provide these Node globals, but
// modules in the dependency graph (e.g. resend -> postal-mime) expect
// them to exist at import time.
import { TextEncoder, TextDecoder } from "node:util";

if (typeof global.TextEncoder === "undefined") {
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder as typeof global.TextDecoder;
}

// fake-indexeddb clones values on write via the global structuredClone,
// which jsdom's environment doesn't provide even though plain Node does.
import v8 from "node:v8";

if (typeof global.structuredClone === "undefined") {
  global.structuredClone = <T>(value: T): T => v8.deserialize(v8.serialize(value));
}

// jsdom doesn't implement IndexedDB at all. fake-indexeddb/auto installs
// a real (in-memory) implementation on the global object so Dexie -- and
// the store layer built on it -- can run under Jest exactly as it would
// in a browser, just without a browser.
import "fake-indexeddb/auto";

// The store reads whichever database the page's layout chose
// (add-demo-mode); under test that is the working copy, as the paired
// layout chooses it.
import { selectDatabase, WORKING_COPY_DB } from "@/lib/domain/db";

selectDatabase(WORKING_COPY_DB);
