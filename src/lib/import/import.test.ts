import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";
import { groupFills } from "./group-fills";
import { buildPlan } from "./plan";
import { parseTradovateFills, type ParsedFill } from "./tradovate";

const fixture = readFileSync("samples/tradovate-fills.csv", "utf8");
const MNQ = { id: "mnq", symbol: "MNQ", tick_size: 0.25, tick_value: 0.5 };

function fill(over: Partial<ParsedFill> & Pick<ParsedFill, "externalId" | "side" | "qty" | "price">): ParsedFill {
  return {
    account: "A",
    contract: "MNQZ6",
    product: "MNQ",
    fee: 0,
    executedAt: `2026-01-01T00:00:${over.externalId.padStart(2, "0")}.000Z`,
    ...over,
  };
}

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, CRLF, BOM and blank lines", () => {
    const rows = parseCsv('﻿a,b\r\n"x,1","he said ""hi"""\r\n\r\nz,\r\n');
    expect(rows).toEqual([
      ["a", "b"],
      ["x,1", 'he said "hi"'],
      ["z", ""],
    ]);
  });
});

describe("parseTradovateFills", () => {
  it("parses the real Fills export", () => {
    const r = parseTradovateFills(fixture);
    if (!r.ok) throw new Error(r.error);
    expect(r.fills).toHaveLength(9);
    expect(r.fills[0]).toMatchObject({
      externalId: "731707770007",
      contract: "MNQZ6",
      product: "MNQ",
      side: "buy",
      qty: 2,
      price: 27089,
      fee: 1,
      executedAt: "2026-11-18T14:40:19.316Z",
    });
    expect(r.fills[1].side).toBe("sell"); // leading space in " Sell" is trimmed
  });

  it("rejects other reports with a pointer to the right one", () => {
    const orders = "orderId,Account,Order ID,B/S,Contract,Product,Status\n1,A,1, Buy,MNQZ6,MNQ, Filled\n";
    const r = parseTradovateFills(orders);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Orders report/);
  });

  it("reports bad rows with their line numbers instead of skipping them", () => {
    const bad = fixture.replace("27089.00", "abc");
    const r = parseTradovateFills(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Line 2: invalid price/);
  });

  it("rejects an empty file", () => {
    expect(parseTradovateFills("")).toEqual({ ok: false, error: "The file is empty." });
  });
});

describe("groupFills on the real export", () => {
  const parsed = parseTradovateFills(fixture);
  if (!parsed.ok) throw new Error(parsed.error);
  const trades = groupFills(parsed.fills);
  const plan = buildPlan(trades, [MNQ], new Set());

  it("finds three round trips", () => {
    expect(trades.map((t) => [t.direction, t.fills.length, t.isClosed])).toEqual([
      ["long", 3, true],
      ["short", 2, true],
      ["long", 4, true],
    ]);
  });

  it("matches Tradovate's own gross P&L per trade (Performance report)", () => {
    // Performance report: -114.00 + -114.50; -71.00; -64.00 + -114.00 + -114.50
    const gross = plan.map((p) => p.netPnl! + p.fees);
    expect(gross[0]).toBeCloseTo(-228.5, 6);
    expect(gross[1]).toBeCloseTo(-71, 6);
    expect(gross[2]).toBeCloseTo(-292.5, 6);
  });

  it("carries commissions through", () => {
    expect(plan.map((p) => p.fees)).toEqual([2, 1, 3]);
    expect(plan.map((p) => p.netPnl)).toEqual([-230.5, -72, -295.5]);
  });

  it("marks everything new, then duplicate once the fills are known", () => {
    expect(plan.every((p) => p.status === "new")).toBe(true);
    const ids = new Set(trades.flatMap((t) => t.fills.map((f) => f.externalId)));
    expect(buildPlan(trades, [MNQ], ids).every((p) => p.status === "duplicate")).toBe(true);
  });
});

describe("groupFills edge cases", () => {
  it("splits a fill that flips the position and divides its fee", () => {
    const trades = groupFills([
      fill({ externalId: "1", side: "buy", qty: 1, price: 100, fee: 0.5 }),
      fill({ externalId: "2", side: "sell", qty: 3, price: 110, fee: 3 }),
      fill({ externalId: "3", side: "buy", qty: 2, price: 105, fee: 1 }),
    ]);
    expect(trades).toHaveLength(2);
    expect(trades[0]).toMatchObject({ direction: "long", isClosed: true });
    expect(trades[0].fills.map((f) => [f.externalId, f.qty, f.fee])).toEqual([
      ["1", 1, 0.5],
      ["2#1", 1, 1],
    ]);
    expect(trades[1]).toMatchObject({ direction: "short", isClosed: true });
    expect(trades[1].fills.map((f) => [f.externalId, f.qty, f.fee])).toEqual([
      ["2#2", 2, 2],
      ["3", 2, 1],
    ]);
  });

  it("leaves a position that is still open unclosed", () => {
    const [t] = groupFills([
      fill({ externalId: "1", side: "sell", qty: 2, price: 100 }),
      fill({ externalId: "2", side: "buy", qty: 1, price: 99 }),
    ]);
    expect(t).toMatchObject({ direction: "short", isClosed: false });
  });

  it("keeps accounts and contracts separate", () => {
    const trades = groupFills([
      fill({ externalId: "1", side: "buy", qty: 1, price: 100, account: "A" }),
      fill({ externalId: "2", side: "buy", qty: 1, price: 100, account: "B" }),
      fill({ externalId: "3", side: "sell", qty: 1, price: 101, account: "A" }),
      fill({ externalId: "4", side: "sell", qty: 1, price: 101, account: "B" }),
    ]);
    expect(trades).toHaveLength(2);
    expect(trades.every((t) => t.isClosed && t.fills.length === 2)).toBe(true);
  });

  it("orders fills with the same timestamp by fill id, not file order", () => {
    const t = "2026-01-01T00:00:00.000Z";
    const trades = groupFills([
      fill({ externalId: "10", side: "sell", qty: 1, price: 101, executedAt: t }),
      fill({ externalId: "9", side: "buy", qty: 1, price: 100, executedAt: t }),
    ]);
    expect(trades).toHaveLength(1);
    expect(trades[0]).toMatchObject({ direction: "long", isClosed: true });
  });
});

describe("buildPlan", () => {
  const entry = fill({ externalId: "1", side: "buy", qty: 1, price: 100 });
  const exit = fill({ externalId: "2", side: "sell", qty: 1, price: 101 });

  it("flags partly imported trades and unknown instruments", () => {
    const trades = groupFills([entry, exit]);
    expect(buildPlan(trades, [MNQ], new Set(["1"]))[0].status).toBe("partial");
    expect(buildPlan(trades, [], new Set())[0].status).toBe("unknown_instrument");
  });
});
