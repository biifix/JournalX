// Parses the manual trade-entry form into the arguments of the `create_trade` RPC.
// Manual entry = one entry fill + optional exit fill (open trade if no exit price).

export interface RpcFill {
  side: "buy" | "sell";
  qty: number;
  price: number;
  fee: number;
  executed_at: string;
}

export interface CreateTradeArgs {
  p_instrument_id: string;
  p_direction: "long" | "short";
  p_planned_stop: number | null;
  p_rating: number | null;
  p_notes: string | null;
  p_fills: RpcFill[];
}

export type ParseResult =
  | { ok: true; args: CreateTradeArgs }
  | { ok: false; error: string };

const blank = (v: string | undefined) => v === undefined || v.trim() === "";

function num(v: string | undefined): number {
  return blank(v) ? NaN : Number(v);
}

function isoTime(v: string | undefined): string | null {
  if (blank(v)) return null;
  const d = new Date(v!);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function parseTradeForm(raw: Record<string, string | undefined>): ParseResult {
  const instrumentId = raw.instrument_id?.trim();
  if (!instrumentId) return { ok: false, error: "Choose an instrument." };

  const direction = raw.direction;
  if (direction !== "long" && direction !== "short")
    return { ok: false, error: "Choose long or short." };

  const qty = num(raw.qty);
  if (!Number.isInteger(qty) || qty <= 0)
    return { ok: false, error: "Quantity must be a positive whole number." };

  const entryPrice = num(raw.entry_price);
  if (!(entryPrice > 0)) return { ok: false, error: "Entry price must be greater than 0." };

  const entryTime = isoTime(raw.entry_time);
  if (!entryTime) return { ok: false, error: "Enter a valid entry time." };

  const entryFee = blank(raw.entry_fee) ? 0 : num(raw.entry_fee);
  const exitFee = blank(raw.exit_fee) ? 0 : num(raw.exit_fee);
  if (!(entryFee >= 0) || !(exitFee >= 0))
    return { ok: false, error: "Fees can't be negative." };

  const entrySide = direction === "long" ? "buy" : "sell";
  const exitSide = direction === "long" ? "sell" : "buy";
  const fills: RpcFill[] = [
    { side: entrySide, qty, price: entryPrice, fee: entryFee, executed_at: entryTime },
  ];

  if (!blank(raw.exit_price)) {
    const exitPrice = num(raw.exit_price);
    if (!(exitPrice > 0)) return { ok: false, error: "Exit price must be greater than 0." };
    const exitTime = isoTime(raw.exit_time);
    if (!exitTime) return { ok: false, error: "Enter a valid exit time." };
    if (new Date(exitTime) < new Date(entryTime))
      return { ok: false, error: "Exit time can't be before entry time." };
    fills.push({ side: exitSide, qty, price: exitPrice, fee: exitFee, executed_at: exitTime });
  }

  let stop: number | null = null;
  if (!blank(raw.stop)) {
    stop = num(raw.stop);
    if (!(stop > 0)) return { ok: false, error: "Stop must be greater than 0." };
    if (direction === "long" ? stop >= entryPrice : stop <= entryPrice)
      return { ok: false, error: "Stop must be on the losing side of entry." };
  }

  let rating: number | null = null;
  if (!blank(raw.rating)) {
    rating = num(raw.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      return { ok: false, error: "Rating must be 1 to 5." };
  }

  return {
    ok: true,
    args: {
      p_instrument_id: instrumentId,
      p_direction: direction,
      p_planned_stop: stop,
      p_rating: rating,
      p_notes: blank(raw.notes) ? null : raw.notes!.trim(),
      p_fills: fills,
    },
  };
}
