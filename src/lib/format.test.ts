import { describe, expect, it } from "vitest";
import { formatAxisMoney, formatDateTime, formatMoney, formatPct, formatR } from "./format";

describe("format", () => {
  it("formats money with sign", () => {
    expect(formatMoney(995)).toBe("+$995.00");
    expect(formatMoney(-63)).toBe("-$63.00");
    expect(formatMoney(0)).toBe("$0.00");
    expect(formatMoney(null)).toBe("—");
  });
  it("formats R", () => {
    expect(formatR(1.99)).toBe("+1.99R");
    expect(formatR(-0.5)).toBe("-0.50R");
    expect(formatR(null)).toBe("—");
  });
  it("formats percentages", () => {
    expect(formatPct(2 / 3)).toBe("66.7%");
    expect(formatPct(null)).toBe("—");
  });
  it("formats axis money", () => {
    expect(formatAxisMoney(1000)).toBe("$1,000");
    expect(formatAxisMoney(-500)).toBe("-$500");
    expect(formatAxisMoney(25000)).toBe("$25K");
    expect(formatAxisMoney(0)).toBe("$0");
  });
  it("formats dates in Chicago time", () => {
    expect(formatDateTime("2026-11-18T15:30:00Z")).toContain("9:30");
    expect(formatDateTime("2026-11-18T15:30:00Z")).toContain("CT");
  });
});
