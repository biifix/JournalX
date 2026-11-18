import { describe, expect, it } from "vitest";
import {
  computeStats,
  dailyPnl,
  exchangeDay,
  equityCurve,
  exchangeWeekday,
  groupStats,
  niceTicks,
  parseRange,
  rangeStart,
  type ClosedTrade,
} from "./stats";

const trade = (over: Partial<ClosedTrade>): ClosedTrade => ({
  id: "a",
  symbol: "ES",
  openedAt: "2026-11-17T15:00:00Z",
  closedAt: "2026-11-17T16:00:00Z",
  netPnl: 0,
  rMultiple: null,
  tags: [],
  ...over,
});

// Worked examples from docs/data-model.md: +995 (1.99R), -63, +900.
const sample = [
  trade({ id: "1", netPnl: 995, rMultiple: 1.99, closedAt: "2026-11-17T16:00:00Z", tags: [{ kind: "setup", name: "ORB" }] }),
  trade({ id: "2", symbol: "MNQ", netPnl: -63, closedAt: "2026-11-18T16:00:00Z", tags: [{ kind: "setup", name: "ORB" }, { kind: "mistake", name: "FOMO" }] }),
  trade({ id: "3", netPnl: 900, closedAt: "2026-11-19T16:00:00Z" }),
];

describe("computeStats", () => {
  it("computes the headline numbers", () => {
    const s = computeStats(sample);
    expect(s.count).toBe(3);
    expect(s.netPnl).toBe(1832);
    expect(s.winRate).toBeCloseTo(2 / 3);
    expect(s.profitFactor).toBeCloseTo(1895 / 63);
    expect(s.avgWin).toBe(947.5);
    expect(s.avgLoss).toBe(-63);
    expect(s.avgR).toBe(1.99); // only trades with a stop count
    expect(s.expectancy).toBeCloseTo(1832 / 3);
    expect(s.largestWin).toBe(995);
    expect(s.largestLoss).toBe(-63);
  });

  it("handles empty and all-winning sets", () => {
    const empty = computeStats([]);
    expect(empty.count).toBe(0);
    expect(empty.winRate).toBeNull();
    expect(empty.netPnl).toBe(0);
    expect(computeStats([sample[0]]).profitFactor).toBeNull();
  });

  it("counts breakeven separately", () => {
    const s = computeStats([trade({ netPnl: 0 }), trade({ netPnl: 10 })]);
    expect(s.breakeven).toBe(1);
    expect(s.winRate).toBe(0.5);
  });
});

describe("equityCurve", () => {
  it("is cumulative in close order, starting at zero", () => {
    const pts = equityCurve([sample[2], sample[0], sample[1]]);
    expect(pts.map((p) => p.cumulative)).toEqual([0, 995, 932, 1832]);
    expect(pts.map((p) => p.n)).toEqual([0, 1, 2, 3]);
  });
  it("accumulates R, counting trades without a stop as 0", () => {
    const pts = equityCurve(sample);
    expect(pts.map((p) => p.cumulativeR)).toEqual([0, 1.99, 1.99, 1.99]);
  });
});

describe("dailyPnl", () => {
  it("buckets by exchange-time day of close", () => {
    // 2026-11-18T03:00Z is still Nov 17 in Chicago (21:00 CST)
    expect(exchangeDay("2026-11-18T03:00:00Z")).toBe("2026-11-17");
    const days = dailyPnl([
      trade({ id: "x", netPnl: 100, closedAt: "2026-11-18T03:00:00Z" }),
      trade({ id: "y", netPnl: -40, closedAt: "2026-11-17T16:00:00Z" }),
      trade({ id: "z", netPnl: 5, closedAt: "2026-11-18T16:00:00Z" }),
    ]);
    expect(days["2026-11-17"]).toEqual({ net: 60, count: 2 });
    expect(days["2026-11-18"]).toEqual({ net: 5, count: 1 });
  });
});

describe("groupStats", () => {
  it("counts a multi-tag trade in each group", () => {
    const groups = groupStats(sample, (t) => t.tags.filter((g) => g.kind === "setup").map((g) => g.name));
    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe("ORB");
    expect(groups[0].stats.count).toBe(2);
    expect(groups[0].stats.netPnl).toBe(932);
  });
});

describe("exchangeWeekday", () => {
  it("uses Chicago time", () => {
    // 03:00Z Wednesday is still Tuesday evening in Chicago.
    expect(exchangeWeekday("2026-11-18T03:00:00Z")).toBe("Tue");
    expect(exchangeWeekday("2026-11-18T15:00:00Z")).toBe("Wed");
  });
});

describe("rangeStart", () => {
  it("returns null for all time and defaults bad input", () => {
    expect(rangeStart("all", new Date())).toBeNull();
    expect(parseRange("nope")).toBe("all");
    expect(parseRange(["30d"])).toBe("30d");
  });
  it("today starts at exchange midnight (CST, UTC-6)", () => {
    expect(rangeStart("today", new Date("2026-11-18T15:30:00Z"))?.toISOString()).toBe("2026-11-18T06:00:00.000Z");
  });
  it("uses the exchange date, not the UTC date", () => {
    // 03:00Z on the 18th is still the 17th in Chicago.
    expect(rangeStart("today", new Date("2026-11-18T03:00:00Z"))?.toISOString()).toBe("2026-11-17T06:00:00.000Z");
  });
  it("handles the DST change (CDT -> CST on 2026-11-01)", () => {
    // 7d window from Nov 3 starts Oct 28 00:00 CDT (UTC-5).
    expect(rangeStart("7d", new Date("2026-11-03T15:00:00Z"))?.toISOString()).toBe("2026-10-28T05:00:00.000Z");
  });
  it("crosses month boundaries", () => {
    expect(rangeStart("30d", new Date("2026-11-18T15:00:00Z"))?.toISOString()).toBe("2026-10-20T05:00:00.000Z");
  });
});

describe("niceTicks", () => {
  it("includes zero and covers the range", () => {
    const t = niceTicks(-60, 995);
    expect(t).toContain(0);
    expect(t[0]).toBeLessThanOrEqual(-60);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(995);
  });
  it("copes with a flat zero range", () => {
    expect(niceTicks(0, 0).length).toBeGreaterThan(1);
  });
});
