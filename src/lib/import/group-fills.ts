import type { Direction, Side } from "../pnl";
import type { ParsedFill } from "./tradovate";

export interface GroupedFill {
  externalId: string;
  side: Side;
  qty: number;
  price: number;
  fee: number;
  executedAt: string;
}

export interface GroupedTrade {
  account: string;
  contract: string;
  product: string;
  direction: Direction;
  fills: GroupedFill[];
  /** False when the position is still open at the end of the file. */
  isClosed: boolean;
}

const round8 = (n: number) => Number(n.toFixed(8));

function byTimeThenId(a: ParsedFill, b: ParsedFill): number {
  if (a.executedAt !== b.executedAt) return a.executedAt < b.executedAt ? -1 : 1;
  return a.externalId.localeCompare(b.externalId, undefined, { numeric: true });
}

/**
 * Turn a flat list of fills into round-trip trades: a trade starts when the position leaves flat and ends
 * when it returns to flat. Fills are grouped per account and contract. A fill that flips the position
 * (e.g. long 1, then sell 3) is split: the closing part ends the trade and the remainder opens the next one,
 * with the fee divided in proportion. Split parts get the ids `<id>#1` and `<id>#2`.
 */
export function groupFills(fills: ParsedFill[]): GroupedTrade[] {
  const byKey = new Map<string, ParsedFill[]>();
  for (const f of fills) {
    const key = `${f.account}\u0000${f.contract}`;
    byKey.set(key, [...(byKey.get(key) ?? []), f]);
  }

  const trades: GroupedTrade[] = [];

  for (const list of byKey.values()) {
    list.sort(byTimeThenId);
    let pos = 0; // signed: long > 0, short < 0
    let current = null as GroupedTrade | null;

    const open = (f: ParsedFill, qty: number, fee: number, id: string) => {
      current = {
        account: f.account,
        contract: f.contract,
        product: f.product,
        direction: f.side === "buy" ? "long" : "short",
        fills: [],
        isClosed: false,
      };
      trades.push(current);
      add(f, qty, fee, id);
    };
    const add = (f: ParsedFill, qty: number, fee: number, id: string) => {
      current!.fills.push({
        externalId: id,
        side: f.side,
        qty,
        price: f.price,
        fee,
        executedAt: f.executedAt,
      });
      pos += f.side === "buy" ? qty : -qty;
    };

    for (const f of list) {
      const sign = f.side === "buy" ? 1 : -1;
      if (pos === 0 || Math.sign(pos) === sign) {
        if (pos === 0) open(f, f.qty, f.fee, f.externalId);
        else add(f, f.qty, f.fee, f.externalId);
        continue;
      }
      // Opposite direction: closes some or all of the position, and may flip it.
      const closeQty = Math.min(f.qty, Math.abs(pos));
      const rest = f.qty - closeQty;
      if (rest === 0) {
        add(f, f.qty, f.fee, f.externalId);
      } else {
        const closeFee = round8((f.fee * closeQty) / f.qty);
        add(f, closeQty, closeFee, `${f.externalId}#1`);
        current!.isClosed = true;
        open(f, rest, round8(f.fee - closeFee), `${f.externalId}#2`);
        continue;
      }
      if (pos === 0) current!.isClosed = true;
    }
  }

  return trades.sort((a, b) => (a.fills[0].executedAt < b.fills[0].executedAt ? -1 : 1));
}
