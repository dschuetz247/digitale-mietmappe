import {
  addCalendarDays,
  caseTimeZone,
  instantOnDate,
  localDateOf,
  sameTimeDaysLater,
} from "@/lib/rules/zoned-time";

/** fix-local-playbook-times, tasks 1.1 and 2.1. Berlin: CET (+1) in winter, CEST (+2) in summer. */

const BERLIN = "Europe/Berlin";

describe("caseTimeZone (task 1.1)", () => {
  it("uses the pinned zone, falls back to Berlin when there is none or it is unusable", () => {
    expect(caseTimeZone({ timeZone: "America/New_York" })).toBe("America/New_York");
    expect(caseTimeZone({})).toBe(BERLIN);
    expect(caseTimeZone({ timeZone: "Not/AZone" })).toBe(BERLIN);
  });
});

describe("wall-clock time to instant (task 2.1)", () => {
  it("reads 08:00 Berlin as 07:00 UTC in winter and 06:00 UTC in summer", () => {
    expect(instantOnDate("2027-01-15", 8, 0, BERLIN).toISOString()).toBe("2027-01-15T07:00:00.000Z");
    expect(instantOnDate("2027-07-15", 8, 0, BERLIN).toISOString()).toBe("2027-07-15T06:00:00.000Z");
  });

  it("holds 08:00 and 20:00 on both change days", () => {
    // Clocks go forward on 28 Mar 2027 at 02:00, back on 31 Oct 2027 at 03:00.
    expect(instantOnDate("2027-03-28", 8, 0, BERLIN).toISOString()).toBe("2027-03-28T06:00:00.000Z");
    expect(instantOnDate("2027-03-27", 20, 0, BERLIN).toISOString()).toBe("2027-03-27T19:00:00.000Z");
    expect(instantOnDate("2027-10-31", 8, 0, BERLIN).toISOString()).toBe("2027-10-31T07:00:00.000Z");
    expect(instantOnDate("2027-10-30", 20, 0, BERLIN).toISOString()).toBe("2027-10-30T18:00:00.000Z");
  });

  it("resolves a time inside the spring-forward gap to the instant after it", () => {
    // 02:30 does not exist on 28 Mar 2027 in Berlin; it moves forward by the gap, to 03:30 CEST.
    expect(instantOnDate("2027-03-28", 2, 30, BERLIN).toISOString()).toBe("2027-03-28T01:30:00.000Z");
  });

  it("gives the date of an instant in the zone, not in UTC", () => {
    expect(localDateOf(new Date("2027-01-15T23:30:00.000Z"), BERLIN)).toBe("2027-01-16");
    expect(addCalendarDays("2027-02-27", 2)).toBe("2027-03-01");
  });

  it("keeps the wall-clock time when adding days across a clock change", () => {
    const beforeChange = new Date("2027-03-26T09:15:00.000Z"); // 10:15 CET
    expect(sameTimeDaysLater(beforeChange, 3, BERLIN).toISOString()).toBe("2027-03-29T08:15:00.000Z"); // 10:15 CEST
  });
});
