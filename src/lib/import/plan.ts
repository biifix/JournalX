import { computeTrade, type Direction } from "../pnl";
import type { GroupedFill, GroupedTrade } from "./group-fills";

export interface PlanInstrument {
  id: string;
  symbol: string;
  tick_size: number;
  tick_value: number;
}

/**
 * new: will be imported. duplicate: every fill was imported before. partial: only some fills were imported
 * before (skipped, to avoid a trade with missing fills). unknown_instrument: no matching instrument.
 */
export type PlanStatus = "new" | "duplicate" | "partial" | "unknown_instrument";

export interface PlanTrade {
  status: PlanStatus;
  product: string;
  contract: string;
  direction: Direction;
  instrumentId: string | null;
  fills: GroupedFill[];
  isClosed: boolean;
  entryQty: number;
  avgEntry: number | null;
  avgExit: number | null;
  fees: number;
  netPnl: number | null;
  openedAt: string;
  closedAt: string | null;
}

/** Match grouped trades to instruments and to fills that were already imported. */
export function buildPlan(
  grouped: GroupedTrade[],
  instruments: PlanInstrument[],
  existingIds: Set<string>,
): PlanTrade[] {
  const bySymbol = new Map(instruments.map((i) => [i.symbol.toUpperCase(), i]));

  return grouped.map((t) => {
    const inst = bySymbol.get(t.product.toUpperCase()) ?? null;
    const known = t.fills.filter((f) => existingIds.has(f.externalId)).length;
    const status: PlanStatus = !inst
      ? "unknown_instrument"
      : known === t.fills.length
        ? "duplicate"
        : known > 0
          ? "partial"
          : "new";

    const result = inst
      ? computeTrade({
          direction: t.direction,
          tickSize: Number(inst.tick_size),
          tickValue: Number(inst.tick_value),
          fills: t.fills,
        })
      : null;
    const exitSide = t.direction === "long" ? "sell" : "buy";

    return {
      status,
      product: t.product,
      contract: t.contract,
      direction: t.direction,
      instrumentId: inst?.id ?? null,
      fills: t.fills,
      isClosed: t.isClosed,
      entryQty: result?.entryQty ?? t.fills.filter((f) => f.side !== exitSide).reduce((s, f) => s + f.qty, 0),
      avgEntry: result?.avgEntry ?? null,
      avgExit: result?.avgExit ?? null,
      fees: t.fills.reduce((s, f) => s + f.fee, 0),
      netPnl: result?.netPnl ?? null,
      openedAt: t.fills[0].executedAt,
      closedAt: t.isClosed ? t.fills[t.fills.length - 1].executedAt : null,
    };
  });
}
