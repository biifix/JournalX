import { describe, expect, it } from "vitest";
import { parseTagNames } from "./tag-input";

describe("parseTagNames", () => {
  it("splits on commas and newlines and trims", () => {
    expect(parseTagNames(" Breakout ,  Pullback\nRetest ")).toEqual({
      ok: true,
      names: ["Breakout", "Pullback", "Retest"],
    });
  });
  it("dedupes case-insensitively and collapses spaces", () => {
    expect(parseTagNames("FOMO, fomo,  late   entry")).toEqual({
      ok: true,
      names: ["FOMO", "late entry"],
    });
  });
  it("handles empty input", () => {
    expect(parseTagNames("")).toEqual({ ok: true, names: [] });
    expect(parseTagNames(null)).toEqual({ ok: true, names: [] });
    expect(parseTagNames(" , ,")).toEqual({ ok: true, names: [] });
  });
  it("rejects over-long names and too many tags", () => {
    expect(parseTagNames("x".repeat(41)).ok).toBe(false);
    expect(parseTagNames(Array.from({ length: 11 }, (_, i) => `t${i}`).join(",")).ok).toBe(false);
  });
});

import { parseTagName } from "./tag-input";

describe("parseTagName", () => {
  it("trims and collapses spaces", () => {
    expect(parseTagName("  late   entry ")).toEqual({ ok: true, name: "late entry" });
  });
  it("rejects empty, comma and too-long names", () => {
    expect(parseTagName("   ").ok).toBe(false);
    expect(parseTagName("a, b").ok).toBe(false);
    expect(parseTagName("x".repeat(41)).ok).toBe(false);
    expect(parseTagName("x".repeat(40)).ok).toBe(true);
  });
});
