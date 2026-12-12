import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import SignInPage from "@/app/(paired)/sign-in/page";
import { de } from "@/lib/strings/de";

jest.mock("next-auth/react", () => ({ signIn: jest.fn() }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function answer(status: number, body: unknown) {
  global.fetch = jest.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  });
}

describe("SignInPage, requesting a code", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<SignInPage />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  async function submitEmail(email: string) {
    const input = container.querySelector<HTMLInputElement>("#email")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, email);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
  }

  const sendButton = () => container.querySelector<HTMLButtonElement>("button[type=submit]")!;

  it("shows the server's message and starts no cooldown when the address is refused with 400", async () => {
    answer(400, { error: de.signIn.emailInvalid });

    await submitEmail("tenant@example");

    expect(container.querySelector("[role=alert]")?.textContent).toBe(de.signIn.emailInvalid);
    expect(container.textContent).not.toContain("Ein neuer Code kann in");
  });

  it("still starts the cooldown when sending failed, because a code is on file (502)", async () => {
    answer(502, { error: de.signIn.codeSendFailed });

    await submitEmail("tenant@example.com");

    expect(container.querySelector("[role=alert]")?.textContent).toBe(de.signIn.codeSendFailed);
    expect(container.textContent).toContain("Ein neuer Code kann in");
    expect(sendButton().disabled).toBe(true);
  });

  it("moves to the code step with the cooldown running after a successful request (200)", async () => {
    answer(200, { ok: true });

    await submitEmail("tenant@example.com");

    expect(container.querySelector("#code")).not.toBeNull();
    expect(container.textContent).toContain("Ein neuer Code kann in");
  });
});
