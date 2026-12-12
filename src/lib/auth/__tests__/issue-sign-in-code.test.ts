import { CODE_TTL_MINUTES } from "@/lib/auth/generate-code";
import { issueSignInCode } from "@/lib/auth/issue-sign-in-code";
import { de } from "@/lib/strings/de";

const EMAIL = "tenant@example.com";

function fakes(overrides: { saved?: boolean; sendError?: unknown } = {}) {
  const { saved = true, sendError } = overrides;
  return {
    codeStore: { save: jest.fn().mockResolvedValue(saved) },
    sendEmail: jest.fn().mockImplementation(async () => {
      if (sendError) throw sendError;
    }),
  };
}

describe("issueSignInCode", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("saves a six-digit code that expires after the code lifetime", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-10-02T10:00:00Z"));
    const deps = fakes();

    await issueSignInCode(EMAIL, deps);

    const [email, code, expiresAt] = deps.codeStore.save.mock.calls[0];
    expect(email).toBe(EMAIL);
    expect(code).toMatch(/^\d{6}$/);
    expect(expiresAt).toEqual(new Date(Date.parse("2026-10-02T10:00:00Z") + CODE_TTL_MINUTES * 60_000));
  });

  it("mails the same code that it saved and reports it as sent", async () => {
    const deps = fakes();

    const outcome = await issueSignInCode(EMAIL, deps);

    const savedCode = deps.codeStore.save.mock.calls[0][1];
    expect(outcome).toEqual({ status: "sent" });
    expect(deps.sendEmail).toHaveBeenCalledWith({
      to: EMAIL,
      subject: de.mail.codeSubject,
      text: de.mail.codeBody(savedCode, CODE_TTL_MINUTES),
    });
  });

  it("sends nothing and reports a cooldown when the store refuses a new code", async () => {
    const deps = fakes({ saved: false });

    const outcome = await issueSignInCode(EMAIL, deps);

    expect(outcome).toEqual({ status: "cooldown" });
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("reports a failed send together with the cause", async () => {
    const cause = new Error("provider is down");
    const deps = fakes({ sendError: cause });

    const outcome = await issueSignInCode(EMAIL, deps);

    expect(outcome).toEqual({ status: "send-failed", error: cause });
  });
});
