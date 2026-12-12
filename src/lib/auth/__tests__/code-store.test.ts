/** @jest-environment node */
import type { Pool } from "pg";
import {
  MAX_CODE_ATTEMPTS,
  defaultCodeStoreLimits,
  type CodeStoreLimits,
} from "@/lib/auth/code-limits";
import { InMemoryCodeStore, type CodeStore } from "@/lib/auth/code-store";
import { PostgresCodeStore } from "@/lib/auth/postgres-code-store";
import { connectTestDatabase, hasTestDatabase } from "@/lib/db/test-database";

let pool: Pool | undefined;

beforeAll(async () => {
  if (hasTestDatabase()) pool = await connectTestDatabase();
});

afterAll(async () => {
  await pool?.end();
});

const implementations: Array<[string, (limits?: CodeStoreLimits) => Promise<CodeStore>]> = [
  ["InMemoryCodeStore", async (limits) => new InMemoryCodeStore(limits)],
];
if (hasTestDatabase()) {
  implementations.push([
    "PostgresCodeStore",
    async (limits) => {
      await pool!.query("truncate sign_in_codes");
      return new PostgresCodeStore(pool!, "test-secret", limits);
    },
  ]);
}

// The real cooldown is a minute; tests that need it to pass use a
// short one and wait it out.
const SHORT_COOLDOWN_MS = 50;
const shortCooldown: CodeStoreLimits = { ...defaultCodeStoreLimits, resendCooldownMs: SHORT_COOLDOWN_MS };
const waitOutShortCooldown = () => new Promise((resolve) => setTimeout(resolve, SHORT_COOLDOWN_MS * 2));

describe.each(implementations)("%s", (_name, makeStore) => {
  let store: CodeStore;

  beforeEach(async () => {
    store = await makeStore();
  });

  it("verifies a code saved for the same address", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));

    await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(true);
  });

  it("is case-insensitive on the address", async () => {
    await store.save("Tenant@Example.com", "123456", new Date(Date.now() + 60_000));

    await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(true);
  });

  it("rejects the wrong code", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));

    await expect(store.verifyAndConsume("tenant@example.com", "000000")).resolves.toBe(false);
  });

  it("rejects an unknown address without distinguishing it from a wrong code", async () => {
    const unknown = await store.verifyAndConsume("nobody@example.com", "123456");
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
    const wrong = await store.verifyAndConsume("tenant@example.com", "000000");

    // Both simply resolve false -- same shape, nothing to tell them
    // apart (platform-storage/spec.md).
    expect(unknown).toBe(false);
    expect(wrong).toBe(false);
  });

  it("rejects an expired code", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() - 1));

    await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(false);
  });

  it("is single-use: a code cannot be replayed after a successful verify", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));

    await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(true);
    await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(false);
  });

  it("a new code overwrites a previous unexpired one once the cooldown has passed", async () => {
    store = await makeStore(shortCooldown);
    await expect(store.save("tenant@example.com", "111111", new Date(Date.now() + 60_000))).resolves.toBe(true);
    await waitOutShortCooldown();
    await expect(store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(true);

    await expect(store.verifyAndConsume("tenant@example.com", "111111")).resolves.toBe(false);
    await expect(store.verifyAndConsume("tenant@example.com", "222222")).resolves.toBe(true);
  });

  describe("attempt limit", () => {
    const wrongGuesses = (n: number) =>
      Array.from({ length: n }, (_, i) => String(900_000 + i));

    it(`refuses the right code after ${MAX_CODE_ATTEMPTS} wrong guesses`, async () => {
      await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
      for (const guess of wrongGuesses(MAX_CODE_ATTEMPTS)) {
        await expect(store.verifyAndConsume("tenant@example.com", guess)).resolves.toBe(false);
      }

      await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(false);
    });

    it("still accepts the right code on the last allowed attempt", async () => {
      await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
      for (const guess of wrongGuesses(MAX_CODE_ATTEMPTS - 1)) {
        await store.verifyAndConsume("tenant@example.com", guess);
      }

      await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(true);
    });

    it("counts wrong guesses made at the same moment just the same", async () => {
      await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
      await Promise.all(
        wrongGuesses(MAX_CODE_ATTEMPTS * 2).map((guess) =>
          store.verifyAndConsume("tenant@example.com", guess),
        ),
      );

      await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(false);
    });

    it("counts per address, so guesses at one don't lock another", async () => {
      await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
      await store.save("other@example.com", "654321", new Date(Date.now() + 60_000));
      for (const guess of wrongGuesses(MAX_CODE_ATTEMPTS)) {
        await store.verifyAndConsume("other@example.com", guess);
      }

      await expect(store.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(true);
    });

    it("gives a locked address a working code again once a new one is issued", async () => {
      store = await makeStore(shortCooldown);
      await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
      for (const guess of wrongGuesses(MAX_CODE_ATTEMPTS)) {
        await store.verifyAndConsume("tenant@example.com", guess);
      }
      await waitOutShortCooldown();
      await expect(store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(true);

      await expect(store.verifyAndConsume("tenant@example.com", "222222")).resolves.toBe(true);
    });
  });

  describe("resend cooldown", () => {
    it("refuses a new code while one issued moments ago is still valid, and keeps that one", async () => {
      await expect(store.save("tenant@example.com", "111111", new Date(Date.now() + 60_000))).resolves.toBe(true);
      await expect(store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(false);

      await expect(store.verifyAndConsume("tenant@example.com", "222222")).resolves.toBe(false);
      await expect(store.verifyAndConsume("tenant@example.com", "111111")).resolves.toBe(true);
    });

    it("applies regardless of the address's case", async () => {
      await store.save("tenant@example.com", "111111", new Date(Date.now() + 60_000));

      await expect(store.save("Tenant@Example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(false);
    });

    it("applies even once the code is locked, so a lock can't be reset straight away", async () => {
      await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
      for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) {
        await store.verifyAndConsume("tenant@example.com", "000000");
      }

      await expect(store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(false);
    });

    it("lets only one of two simultaneous requests issue a code", async () => {
      const results = await Promise.all([
        store.save("tenant@example.com", "111111", new Date(Date.now() + 60_000)),
        store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000)),
      ]);

      expect(results.filter(Boolean)).toHaveLength(1);
    });

    it("does not hold up an address whose code has already been used", async () => {
      await store.save("tenant@example.com", "111111", new Date(Date.now() + 60_000));
      await store.verifyAndConsume("tenant@example.com", "111111");

      await expect(store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(true);
    });

    it("does not hold up an address whose code has expired", async () => {
      await store.save("tenant@example.com", "111111", new Date(Date.now() - 1));

      await expect(store.save("tenant@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(true);
    });

    it("does not hold up other addresses", async () => {
      await store.save("tenant@example.com", "111111", new Date(Date.now() + 60_000));

      await expect(store.save("other@example.com", "222222", new Date(Date.now() + 60_000))).resolves.toBe(true);
    });
  });
});

(hasTestDatabase() ? describe : describe.skip)("PostgresCodeStore storage", () => {
  let store: PostgresCodeStore;

  beforeEach(async () => {
    await pool!.query("truncate sign_in_codes");
    store = new PostgresCodeStore(pool!, "test-secret");
  });

  it("holds only an address, a hash of the code, its expiry, issue time and attempt count", async () => {
    const { rows } = await pool!.query<{ column_name: string }>(
      "select column_name from information_schema.columns where table_name = 'sign_in_codes' order by column_name",
    );
    expect(rows.map((r) => r.column_name)).toEqual([
      "attempts",
      "code_hash",
      "email",
      "expires_at",
      "issued_at",
    ]);
  });

  it("never counts more attempts than the limit, even for simultaneous guesses", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));
    // The pool's ten connections, so these really do run in parallel.
    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        store.verifyAndConsume("tenant@example.com", String(900_000 + i)),
      ),
    );

    const { rows } = await pool!.query<{ attempts: number }>("select attempts from sign_in_codes");
    expect(rows).toEqual([{ attempts: MAX_CODE_ATTEMPTS }]);
  });

  it("never stores the code itself", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));

    const { rows } = await pool!.query<{ code_hash: string }>("select code_hash from sign_in_codes");
    expect(rows).toHaveLength(1);
    expect(rows[0].code_hash).not.toContain("123456");
  });

  it("a code hashed under a different secret does not verify", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));

    const otherSecret = new PostgresCodeStore(pool!, "a-different-secret");
    await expect(otherSecret.verifyAndConsume("tenant@example.com", "123456")).resolves.toBe(false);
  });

  it("clears out expired codes when a new one is saved", async () => {
    await store.save("stale@example.com", "123456", new Date(Date.now() - 60_000));
    await store.save("tenant@example.com", "654321", new Date(Date.now() + 60_000));

    const { rows } = await pool!.query<{ email: string }>("select email from sign_in_codes");
    expect(rows.map((r) => r.email)).toEqual(["tenant@example.com"]);
  });

  it("lets only one of two simultaneous correct attempts succeed", async () => {
    await store.save("tenant@example.com", "123456", new Date(Date.now() + 60_000));

    const results = await Promise.all([
      store.verifyAndConsume("tenant@example.com", "123456"),
      store.verifyAndConsume("tenant@example.com", "123456"),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});
