import { describe, expect, it } from "vitest";
import { parseTradeForm } from "./trade-input";

const base = {
  instrument_id: "11111111-1111-1111-1111-111111111111",
  direction: "long",
  qty: "2",
  entry_price: "5000",
  entry_time: "2026-11-18T09:30:00Z",
  exit_price: "5010",
  exit_time: "2026-11-18T10:00:00Z",
  entry_fee: "2.5",
  exit_fee: "2.5",
};

describe("parseTradeForm", () => {
  it("builds entry and exit fills for a long", () => {
    const r = parseTradeForm(base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.args.p_fills.map((f) => f.side)).toEqual(["buy", "sell"]);
    expect(r.args.p_fills[1].price).toBe(5010);
  });

  it("flips sides for a short", () => {
    const r = parseTradeForm({ ...base, direction: "short", stop: "5005" });
    expect(r.ok && r.args.p_fills.map((f) => f.side)).toEqual(["sell", "buy"]);
  });

  it("creates an open trade when there is no exit price", () => {
    const r = parseTradeForm({ ...base, exit_price: "", exit_time: "" });
    expect(r.ok && r.args.p_fills.length).toBe(1);
  });

  it.each([
    [{ qty: "1.5" }, /whole number/],
    [{ qty: "0" }, /whole number/],
    [{ entry_price: "-1" }, /Entry price/],
    [{ exit_time: "2026-11-18T09:00:00Z" }, /before entry/],
    [{ stop: "5001" }, /losing side/],
    [{ direction: "short", stop: "4995" }, /losing side/],
    [{ rating: "6" }, /Rating/],
    [{ entry_fee: "-1" }, /Fees/],
    [{ instrument_id: "" }, /instrument/],
  ])("rejects %j", (patch, msg) => {
    const r = parseTradeForm({ ...base, ...patch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(msg);
  });
});
