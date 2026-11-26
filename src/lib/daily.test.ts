import { describe, expect, it } from "vitest";
import { asBias, asOutcome, biasAccuracy, shortDay } from "./daily";

describe("daily bias helpers", () => {
  it("accepts only known values", () => {
    expect(asBias("bullish")).toBe("bullish");
    expect(asBias("sideways")).toBeNull();
    expect(asBias("")).toBeNull();
    expect(asOutcome("partial")).toBe("partial");
    expect(asOutcome(null)).toBeNull();
  });
  it("counts accuracy over marked days only", () => {
    expect(biasAccuracy([{ outcome: "right" }, { outcome: "right" }, { outcome: "wrong" }, { outcome: null }])).toEqual({
      marked: 3,
      right: 2,
      partial: 0,
      wrong: 1,
    });
  });
  it("formats a day without shifting it", () => {
    expect(shortDay("2026-11-23")).toBe("Mon, Nov 23");
  });
});
