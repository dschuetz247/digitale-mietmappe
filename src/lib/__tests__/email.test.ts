import { sendTransactionalEmail } from "@/lib/email";

describe("sendTransactionalEmail", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("refuses to send without EMAIL_FROM configured", async () => {
    await expect(
      sendTransactionalEmail({
        to: "tenant@example.com",
        subject: "Your code",
        text: "123456",
      }),
    ).rejects.toThrow(/EMAIL_FROM/);
  });

  it("refuses to send without RESEND_API_KEY configured", async () => {
    process.env.EMAIL_FROM = "Mieter Buddy <noreply@example.com>";

    await expect(
      sendTransactionalEmail({
        to: "tenant@example.com",
        subject: "Your code",
        text: "123456",
      }),
    ).rejects.toThrow(/RESEND_API_KEY/);
  });

  describe("in local development with no provider", () => {
    const setNodeEnv = (value: string) => {
      (process.env as Record<string, string>).NODE_ENV = value;
    };

    it("prints the mail to the console instead of sending or failing", async () => {
      setNodeEnv("development");
      const info = jest.spyOn(console, "info").mockImplementation(() => {});

      await sendTransactionalEmail({ to: "tenant@example.com", subject: "Code", text: "123456" });

      expect(info).toHaveBeenCalledWith(expect.stringContaining("123456"));
      info.mockRestore();
    });

    it("still refuses in production", async () => {
      setNodeEnv("production");
      await expect(
        sendTransactionalEmail({ to: "tenant@example.com", subject: "Code", text: "123456" }),
      ).rejects.toThrow(/EMAIL_FROM/);
    });
  });
});
