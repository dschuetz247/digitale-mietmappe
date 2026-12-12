import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TodayBadge } from "@/components/today-badge";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("TodayBadge", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 9, 1, 14, 30));
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  it("shows today's date in German with a machine-readable datetime", () => {
    act(() => root.render(<TodayBadge />));
    const time = container.querySelector("time");
    expect(time?.textContent).toBe("Donnerstag, 01.10.2026");
    expect(time?.getAttribute("datetime")).toBe("2026-10-01");
  });

  it("rolls over to the next day when midnight passes", () => {
    act(() => root.render(<TodayBadge />));
    act(() => {
      jest.setSystemTime(new Date(2026, 9, 2, 0, 0, 5));
      jest.advanceTimersByTime(60_000);
    });
    expect(container.querySelector("time")?.textContent).toBe("Freitag, 02.10.2026");
  });
});
