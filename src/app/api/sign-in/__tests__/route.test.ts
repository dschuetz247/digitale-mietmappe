/**
 * @jest-environment node
 */
import { POST } from "@/app/api/sign-in/route";
import { codeStore } from "@/lib/auth/code-store";
import { sendTransactionalEmail } from "@/lib/email";
import { de } from "@/lib/strings/de";

jest.mock("../../../../lib/auth/code-store", () => ({ codeStore: { save: jest.fn() } }));
jest.mock("../../../../lib/email", () => ({ sendTransactionalEmail: jest.fn() }));

const TENANT_EMAIL = "tenant@example.com";

function signInRequest(body: unknown): Request {
  return new Request("http://localhost/api/sign-in", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

describe("POST /api/sign-in when sending the code fails", () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    (codeStore.save as jest.Mock).mockResolvedValue(true);
    (sendTransactionalEmail as jest.Mock).mockRejectedValue(
      new Error("Failed to send email: provider is down"),
    );
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("still tells the tenant sending failed, unchanged", async () => {
    const response = await POST(signInRequest({ email: TENANT_EMAIL }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: de.signIn.codeSendFailed });
  });

  it("logs the real cause so a failure can be diagnosed", async () => {
    await POST(signInRequest({ email: TENANT_EMAIL }));

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(errorSpy.mock.calls[0])).toContain("provider is down");
  });

  it("never writes the tenant's email address to the log", async () => {
    await POST(signInRequest({ email: TENANT_EMAIL }));

    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(TENANT_EMAIL);
  });
});

describe("POST /api/sign-in, the rest of its behaviour", () => {
  beforeEach(() => {
    (codeStore.save as jest.Mock).mockReset().mockResolvedValue(true);
    (sendTransactionalEmail as jest.Mock).mockReset().mockResolvedValue(undefined);
  });

  it("saves a code and mails it to the address, then answers ok", async () => {
    const response = await POST(signInRequest({ email: TENANT_EMAIL }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(codeStore.save).toHaveBeenCalledWith(TENANT_EMAIL, expect.stringMatching(/^\d{6}$/), expect.any(Date));
    expect(sendTransactionalEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: TENANT_EMAIL, subject: de.mail.codeSubject }),
    );
  });

  it("answers ok but sends nothing during the resend cooldown", async () => {
    (codeStore.save as jest.Mock).mockResolvedValue(false);

    const response = await POST(signInRequest({ email: TENANT_EMAIL }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(sendTransactionalEmail).not.toHaveBeenCalled();
  });

  it("answers 400 for unreadable JSON and does nothing else", async () => {
    const response = await POST(
      new Request("http://localhost/api/sign-in", { method: "POST", body: "{not json" }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: de.signIn.emailMissing });
    expect(codeStore.save).not.toHaveBeenCalled();
  });

  it("answers 400 for something that is not an email and does nothing else", async () => {
    const response = await POST(signInRequest({ email: "hello" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: de.signIn.emailInvalid });
    expect(codeStore.save).not.toHaveBeenCalled();
    expect(sendTransactionalEmail).not.toHaveBeenCalled();
  });
});
