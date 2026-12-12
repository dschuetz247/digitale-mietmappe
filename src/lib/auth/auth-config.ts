import Credentials from "next-auth/providers/credentials";
import type { NextAuthConfig } from "next-auth";
import { codeStore } from "@/lib/auth/code-store";

/**
 * The one configuration that satisfies D6/`platform-storage/spec.md`:
 * "SHALL NOT create an account -- no password, no session table, no
 * reset flow, no recovery mechanism, and no case content on the
 * server." (Recorded as risk R45 after a first pass nearly used
 * Supabase Auth's own OTP flow instead, which persists exactly the
 * account/session row this forbids.)
 *
 *   - session.strategy: "jwt" -- the session is a signed token the
 *     browser holds, not a row in a database this app owns.
 *   - No `adapter` configured, at all. NextAuth's adapter is what would
 *     persist a user/session/account table; its absence isn't a
 *     configuration value to tune, it's the whole point.
 *   - Credentials, not Email -- NextAuth's built-in Email provider is
 *     a magic link, which D6 explicitly rules out (opens the device's
 *     default browser, which may not be the one holding the working
 *     copy). The six-digit code is verified here instead, entered by
 *     the tenant in the same tab.
 *
 * Task 4.5's acceptance check (no user/session row is ever created) is
 * therefore not something this file asserts -- it's a consequence of
 * what isn't configured. This lives in its own module, separate from
 * src/auth.ts's `NextAuth(authConfig)` call, so
 * src/lib/auth/__tests__/auth-config.test.ts can import and assert on
 * the plain config object without loading next-auth's main entry,
 * which is ESM-only and not something Jest's CJS runtime can require.
 */
export const authConfig: NextAuthConfig = {
  // "The pairing persists locally, so the screen is seen once, and again
  // only after storage loss" (docs/product-brief.md §7.5) -- a long
  // maxAge approximates that;
  // NextAuth's own 30-day default would re-prompt far sooner than the
  // spec intends.
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 365 },
  providers: [
    Credentials({
      name: "Emailed code",
      credentials: {
        email: { label: "Email", type: "email" },
        code: { label: "Code", type: "text" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email : undefined;
        const code = typeof credentials?.code === "string" ? credentials.code : undefined;
        if (!email || !code) return null;

        const valid = await codeStore.verifyAndConsume(email, code);
        if (!valid) return null;

        // The only claim carried in the token is the address itself --
        // nothing else exists server-side to attach to it.
        return { id: email, email };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.email) token.email = user.email;
      return token;
    },
    async session({ session, token }) {
      if (token.email && session.user) session.user.email = token.email as string;
      return session;
    },
  },
  pages: {
    signIn: "/sign-in",
  },
};
