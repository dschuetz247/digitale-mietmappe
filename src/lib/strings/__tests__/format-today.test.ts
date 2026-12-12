import { formatToday } from "@/lib/strings/format";

describe("formatToday", () => {
  it("writes the weekday and TT.MM.JJJJ in German", () => {
    expect(formatToday(new Date(2026, 9, 1, 14, 30))).toBe("Donnerstag, 01.10.2026");
  });

  it("uses the device's local calendar day, even just after midnight", () => {
    expect(formatToday(new Date(2026, 0, 5, 0, 5))).toBe("Montag, 05.01.2026");
  });
});
