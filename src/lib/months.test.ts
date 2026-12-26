import { createFormatter } from "next-intl";
import { describe, expect, it } from "vitest";
import { formatMonth, groupByMonth } from "./months";

const format = createFormatter({ locale: "ro", timeZone: "Europe/Bucharest" });

describe("groupByMonth", () => {
  it("groups events by the month they start in, in list order", () => {
    const events = [
      { id: "a", start_date: "2027-01-10" },
      { id: "b", start_date: "2027-01-31" },
      { id: "c", start_date: "2027-03-01" },
      { id: "d", start_date: "2028-01-05" },
    ];
    expect(groupByMonth(events)).toEqual([
      { month: "2027-01", events: [events[0], events[1]] },
      { month: "2027-03", events: [events[2]] },
      { month: "2028-01", events: [events[3]] },
    ]);
  });

  it("puts a race over two months under its first month", () => {
    const event = { start_date: "2027-01-31", end_date: "2027-02-01" };
    expect(groupByMonth([event])).toEqual([{ month: "2027-01", events: [event] }]);
  });

  it("never repeats a month, even if the list is out of order", () => {
    const events = [
      { start_date: "2027-01-10" },
      { start_date: "2027-02-10" },
      { start_date: "2027-01-20" },
    ];
    expect(groupByMonth(events).map((group) => group.month)).toEqual(["2027-01", "2027-02"]);
  });

  it("returns no groups for no events", () => {
    expect(groupByMonth([])).toEqual([]);
  });
});

describe("formatMonth", () => {
  it("names the month and year, starting with a capital", () => {
    expect(formatMonth(format, "2027-01")).toBe("Ianuarie 2027");
    expect(formatMonth(format, "2027-12")).toBe("Decembrie 2027");
  });
});
