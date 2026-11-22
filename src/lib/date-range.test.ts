import { describe, expect, it } from "vitest";
import {
  PRESETS,
  addDays,
  formatDay,
  formatTime,
  localDateTime,
  parseTimeInput,
  splitLocalDateTime,
  matchPreset,
  monthCells,
  parseDateInput,
  presetRange,
  shiftMonth,
} from "./date-range";

const TODAY = "2026-11-22"; // a Sunday

describe("presetRange", () => {
  it.each([
    ["today", "2026-11-22", "2026-11-22"],
    ["week", "2026-11-16", "2026-11-22"],
    ["month", "2026-11-01", "2026-11-30"],
    ["last30", "2026-10-24", "2026-11-22"],
    ["lastMonth", "2026-10-01", "2026-10-31"],
    ["quarter", "2026-10-01", "2026-12-31"],
    ["ytd", "2026-01-01", "2026-11-22"],
  ] as const)("%s", (id, from, to) => {
    expect(presetRange(id, TODAY)).toEqual({ from, to });
  });

  it("starts the week on Monday", () => {
    expect(presetRange("week", "2026-11-23")).toEqual({ from: "2026-11-23", to: "2026-11-29" }); // a Monday
    expect(presetRange("week", "2026-11-25")).toEqual({ from: "2026-11-23", to: "2026-11-29" });
  });

  it("crosses year boundaries", () => {
    expect(presetRange("lastMonth", "2027-01-15")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(presetRange("last30", "2027-01-10")).toEqual({ from: "2026-12-12", to: "2027-01-10" });
    expect(presetRange("quarter", "2026-02-10")).toEqual({ from: "2026-01-01", to: "2026-03-31" });
  });

  it("handles leap years", () => {
    expect(presetRange("month", "2028-02-10").to).toBe("2028-02-29");
  });
});

describe("matchPreset", () => {
  it("recognises every preset's own range", () => {
    for (const p of PRESETS) {
      const r = presetRange(p.id, TODAY);
      // "today" and "week"/"month" can coincide with another preset; each must match one of the list.
      expect(matchPreset(r.from, r.to, TODAY)).not.toBeNull();
    }
    expect(matchPreset("2026-11-01", "2026-11-30", TODAY)).toBe("month");
  });
  it("returns null for other ranges and open-ended ones", () => {
    expect(matchPreset("2026-11-02", "2026-11-05", TODAY)).toBeNull();
    expect(matchPreset("2026-11-01", null, TODAY)).toBeNull();
  });
});

describe("parseDateInput", () => {
  it("reads the supported formats", () => {
    expect(parseDateInput("2026-09-01")).toBe("2026-09-01");
    expect(parseDateInput("9/1/2026")).toBe("2026-09-01");
    expect(parseDateInput("Sep 1, 2026")).toBe("2026-09-01");
    expect(parseDateInput("  september 30 2026 ")).toBe("2026-09-30");
  });
  it("rejects nonsense and impossible dates", () => {
    for (const bad of ["", "soon", "2026-02-30", "13/1/2026", "Foo 1, 2026", "Sep 31, 2026"]) {
      expect(parseDateInput(bad)).toBeNull();
    }
  });
  it("round-trips with formatDay", () => {
    expect(parseDateInput(formatDay("2026-09-01"))).toBe("2026-09-01");
    expect(formatDay("2026-09-01")).toBe("Sep 1, 2026");
  });
});

describe("calendar helpers", () => {
  it("pads the first week so Monday is the first column", () => {
    const cells = monthCells({ year: 2026, month: 8 }); // September 2026 starts on a Tuesday
    expect(cells.slice(0, 2)).toEqual([null, "2026-09-01"]);
    expect(cells).toHaveLength(1 + 30);
    expect(monthCells({ year: 2026, month: 5 })[0]).toBe("2026-06-01"); // June 2026 starts on a Monday
  });
  it("shifts months across years and adds days", () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("time helpers", () => {
  it("reads 12-hour and 24-hour times", () => {
    expect(parseTimeInput("9:30")).toEqual({ h: 9, m: 30 });
    expect(parseTimeInput("09:30")).toEqual({ h: 9, m: 30 });
    expect(parseTimeInput("9:30 pm")).toEqual({ h: 21, m: 30 });
    expect(parseTimeInput("9PM")).toEqual({ h: 21, m: 0 });
    expect(parseTimeInput("21:05")).toEqual({ h: 21, m: 5 });
    expect(parseTimeInput("12:00 am")).toEqual({ h: 0, m: 0 });
    expect(parseTimeInput("12:15 PM")).toEqual({ h: 12, m: 15 });
  });
  it("rejects invalid times", () => {
    for (const bad of ["", "soon", "24:00", "9:60", "13 pm", "0 am", "9:5"]) expect(parseTimeInput(bad)).toBeNull();
  });
  it("formats times and round-trips the local value", () => {
    expect(formatTime({ h: 0, m: 5 })).toBe("12:05 AM");
    expect(formatTime({ h: 12, m: 0 })).toBe("12:00 PM");
    expect(formatTime({ h: 21, m: 30 })).toBe("9:30 PM");
    const v = localDateTime("2026-09-01", { h: 9, m: 5 });
    expect(v).toBe("2026-09-01T09:05");
    expect(splitLocalDateTime(v)).toEqual({ day: "2026-09-01", time: { h: 9, m: 5 } });
    expect(splitLocalDateTime("2026-09-01T25:00")).toBeNull();
    expect(splitLocalDateTime("")).toBeNull();
  });
});
