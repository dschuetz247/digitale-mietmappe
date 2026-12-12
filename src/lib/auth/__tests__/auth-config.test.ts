import { authConfig } from "@/lib/auth/auth-config";

/**
 * Task 4.5's acceptance check, made literal: R45 exists because a
 * config that "looks like" it satisfies D6 can still quietly persist
 * an account. This test fails the build if either property regresses,
 * rather than relying on the config's own comments staying honest.
 */
describe("NextAuth config (task 4.5 / R45)", () => {
  it("configures no adapter -- nothing here can persist a user or session row", () => {
    expect(authConfig.adapter).toBeUndefined();
  });

  it("uses the JWT session strategy, not a database-backed session", () => {
    expect(authConfig.session?.strategy).toBe("jwt");
  });

  it("carries the signed-in address through the token into the session", async () => {
    // /api/reminders takes the address from session.user.email, never
    // the request body -- so this chain is what lets a tenant opt in.
    const { jwt, session } = authConfig.callbacks!;
    const token = await jwt!({
      token: {},
      user: { id: "tenant@example.com", email: "tenant@example.com" },
    } as Parameters<NonNullable<typeof jwt>>[0]);
    const result = await session!({
      session: { user: {}, expires: "" },
      token,
    } as Parameters<NonNullable<typeof session>>[0]);

    expect(result.user?.email).toBe("tenant@example.com");
  });

  it("does not use the built-in Email (magic link) provider", () => {
    const providerIds = authConfig.providers.map((p) =>
      typeof p === "function" ? p({}).id : p.id,
    );
    expect(providerIds).not.toContain("email");
    expect(providerIds).toContain("credentials");
  });
});
