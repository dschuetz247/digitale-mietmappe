import { parseSignInBody } from "@/lib/auth/parse-sign-in-body";
import { de } from "@/lib/strings/de";

describe("parseSignInBody", () => {
  it("accepts a body with a plausible email address", () => {
    expect(parseSignInBody({ email: "tenant@example.com" })).toEqual({
      ok: true,
      email: "tenant@example.com",
    });
  });

  it.each([
    ["null", null],
    ["a string", "tenant@example.com"],
    ["an array", []],
    ["a body without email", {}],
    ["an empty email", { email: "" }],
    ["a non-string email", { email: 42 }],
  ])("reports a missing email for %s", (_label, body) => {
    expect(parseSignInBody(body)).toEqual({
      ok: false,
      error: de.signIn.emailMissing,
    });
  });

  it.each(["hello", "tenant@", "@example.com", "tenant@example", "ten ant@example.com"])(
    "rejects %j as not an email address",
    (email) => {
      expect(parseSignInBody({ email })).toEqual({
        ok: false,
        error: de.signIn.emailInvalid,
      });
    },
  );
});
