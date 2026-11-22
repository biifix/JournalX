import { describe, expect, it } from "vitest";
import { formatAxisMoney, formatDateTime, formatMoney, formatPct, formatPrice, formatR } from "./format";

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
  it("formats prices to two decimals", () => {
    expect(formatPrice(26255.666666666667)).toBe("26,255.67");
    expect(formatPrice(27031.875)).toBe("27,031.88");
    expect(formatPrice(27089)).toBe("27,089.00");
    expect(formatPrice("5000.50000000")).toBe("5,000.50");
    expect(formatPrice(0.1)).toBe("0.10");
    expect(formatPrice(null)).toBe("—");
    expect(formatPrice(undefined)).toBe("—");
    expect(formatPrice("abc")).toBe("—");
  });
});
