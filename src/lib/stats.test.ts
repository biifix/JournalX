import { describe, expect, it } from "vitest";
import {
  computeStats,
  dailyPnl,
  exchangeDay,
  equityCurve,
  exchangeWeekday,
  groupByDay,
  groupStats,
  niceTicks,
  parseDay,
  resolveRange,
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
    expect(days["2026-11-17"]).toEqual({ net: 60, count: 2, wins: 1 });
    expect(days["2026-11-18"]).toEqual({ net: 5, count: 1, wins: 1 });
  });
});

describe("groupByDay", () => {
  it("groups by exchange-time day of close, oldest first", () => {
    const days = groupByDay([
      trade({ id: "late", closedAt: "2026-11-17T20:00:00Z" }),
      trade({ id: "next", closedAt: "2026-11-18T16:00:00Z" }),
      trade({ id: "early", closedAt: "2026-11-17T15:00:00Z" }),
      trade({ id: "overnight", closedAt: "2026-11-18T03:00:00Z" }), // still Nov 17 in Chicago
    ]);
    expect(days["2026-11-17"].map((t) => t.id)).toEqual(["early", "late", "overnight"]);
    expect(days["2026-11-18"].map((t) => t.id)).toEqual(["next"]);
    expect(Object.keys(days)).toHaveLength(2);
  });
});

describe("dailyPnl wins", () => {
  it("counts only trades with a net gain, not breakeven or losses", () => {
    const days = dailyPnl([
      trade({ id: "a", netPnl: 50 }),
      trade({ id: "b", netPnl: 0 }),
      trade({ id: "c", netPnl: -20 }),
    ]);
    expect(days["2026-11-17"]).toEqual({ net: 30, count: 3, wins: 1 });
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

describe("resolveRange", () => {
  it("is unbounded when no dates are given", () => {
    expect(resolveRange({})).toEqual({ start: null, end: null, from: null, to: null });
    expect(resolveRange({ from: "", to: "" }).start).toBeNull();
  });

  it("includes both days, in Chicago time", () => {
    const w = resolveRange({ from: "2026-11-18", to: "2026-11-18" });
    expect(w.start?.toISOString()).toBe("2026-11-18T06:00:00.000Z");
    expect(w.end?.toISOString()).toBe("2026-11-19T06:00:00.000Z");
  });

  it("handles the daylight-saving change on 2026-11-01", () => {
    const w = resolveRange({ from: "2026-11-01", to: "2026-11-01" });
    expect(w.start?.toISOString()).toBe("2026-11-01T05:00:00.000Z"); // midnight CDT
    expect(w.end?.toISOString()).toBe("2026-11-02T06:00:00.000Z"); // midnight CST
  });

  it("allows an open-ended range", () => {
    const w = resolveRange({ from: "2026-10-01" });
    expect(w).toMatchObject({ from: "2026-10-01", to: null, end: null });
    expect(w.start?.toISOString()).toBe("2026-10-01T05:00:00.000Z");
    expect(resolveRange({ to: "2026-10-01" }).start).toBeNull();
  });

  it("swaps a reversed range and ignores invalid dates", () => {
    expect(resolveRange({ from: "2026-11-20", to: "2026-11-10" })).toMatchObject({
      from: "2026-11-10",
      to: "2026-11-20",
    });
    expect(resolveRange({ from: "2026-02-30", to: "nope" })).toMatchObject({ from: null, to: null });
  });

  it("crosses month and year boundaries", () => {
    expect(resolveRange({ from: "2026-12-31", to: "2026-12-31" }).end?.toISOString()).toBe("2027-01-01T06:00:00.000Z");
  });
});

describe("parseDay", () => {
  it("accepts real days only", () => {
    expect(parseDay("2026-02-28")).toBe("2026-02-28");
    expect(parseDay("2026-02-29")).toBeNull();
    expect(parseDay("26-11-01")).toBeNull();
    expect(parseDay(["2026-11-01"])).toBe("2026-11-01");
  });
});
