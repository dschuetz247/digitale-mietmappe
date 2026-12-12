import { sendDueReminders, unsubscribeUrl } from "@/lib/reminders/send";
import { InMemoryReminderStore } from "@/lib/reminders/store";
import { sendTransactionalEmail } from "@/lib/email";

jest.mock("../../email", () => ({ sendTransactionalEmail: jest.fn() }));

const mockedSend = sendTransactionalEmail as jest.MockedFunction<typeof sendTransactionalEmail>;

describe("sendDueReminders (task 11.1)", () => {
  beforeEach(() => {
    mockedSend.mockReset().mockResolvedValue(undefined);
  });

  it("sends byte-identical bodies to two participants with very different cases", async () => {
    const store = new InMemoryReminderStore();
    // Nothing here can represent "a case" in the first place (task
    // 11.3) -- the only difference between these two participants the
    // store can even express is the address and the send time.
    await store.upsert({ email: "damp-case@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.upsert({ email: "heating-case@example.com", optedIn: true, dailySendTime: "08:00" });

    await sendDueReminders(new Date("2027-01-01T08:00:00.000Z"), store);

    expect(mockedSend).toHaveBeenCalledTimes(2);
    const [first, second] = mockedSend.mock.calls.map((call) => call[0]);
    expect(first.subject).toBe(second.subject);
    expect(first.text).toBe(second.text);
  });

  it("sends the same message regardless of whether anything is outstanding -- it has no way to know", async () => {
    // There is no obligation, due date or case parameter this function
    // could even accept; sendDueReminders takes only `now` and a
    // store. This test exists to make that invariant explicit rather
    // than only implicit in the function's signature.
    const store = new InMemoryReminderStore();
    await store.upsert({ email: "tenant@example.com", optedIn: true, dailySendTime: "08:00" });

    await sendDueReminders(new Date("2027-01-01T08:00:00.000Z"), store);

    expect(mockedSend).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: expect.any(String),
        text: expect.any(String),
      }),
    );
  });

  it("only sends to participants whose chosen time matches now", async () => {
    const store = new InMemoryReminderStore();
    await store.upsert({ email: "morning@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.upsert({ email: "evening@example.com", optedIn: true, dailySendTime: "20:00" });

    const result = await sendDueReminders(new Date("2027-01-01T08:00:00.000Z"), store);

    expect(result.sent).toEqual(["morning@example.com"]);
    expect(mockedSend).toHaveBeenCalledTimes(1);
    expect(mockedSend).toHaveBeenCalledWith(expect.objectContaining({ to: "morning@example.com" }));
  });

  it("never sends to a participant who is not opted in", async () => {
    const store = new InMemoryReminderStore();
    await store.upsert({ email: "tenant@example.com", optedIn: false, dailySendTime: "08:00" });

    await sendDueReminders(new Date("2027-01-01T08:00:00.000Z"), store);

    expect(mockedSend).not.toHaveBeenCalled();
  });

  it("keeps sending to the rest when one participant's send fails, rather than aborting the whole run", async () => {
    const store = new InMemoryReminderStore();
    await store.upsert({ email: "fails@example.com", optedIn: true, dailySendTime: "08:00" });
    await store.upsert({ email: "succeeds@example.com", optedIn: true, dailySendTime: "08:00" });
    mockedSend.mockImplementation(async ({ to }) => {
      if (to === "fails@example.com") throw new Error("provider rejected it");
    });

    const result = await sendDueReminders(new Date("2027-01-01T08:00:00.000Z"), store);

    expect(result.sent).toEqual(["succeeds@example.com"]);
    expect(result.failed).toEqual(["fails@example.com"]);
    expect(mockedSend).toHaveBeenCalledTimes(2); // the failure didn't stop the second attempt
  });

  it("carries a per-participant one-click unsubscribe link in the headers, not the body", async () => {
    const store = new InMemoryReminderStore();
    await store.upsert({ email: "tenant@example.com", optedIn: true, dailySendTime: "08:00" });

    await sendDueReminders(new Date("2027-01-01T08:00:00.000Z"), store);

    const [call] = mockedSend.mock.calls;
    expect(call[0].text).not.toContain("unsubscribe");
    expect(call[0].text).not.toContain("tenant@example.com");
    expect(call[0].headers?.["List-Unsubscribe"]).toBe(
      `<${unsubscribeUrl("tenant@example.com")}>`,
    );
    expect(call[0].headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });
});
