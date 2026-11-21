import type { Side } from "../pnl";
import { parseCsv } from "./csv";

/** One execution from a broker export, before it is grouped into trades. */
export interface ParsedFill {
  externalId: string;
  account: string;
  contract: string; // e.g. MNQZ6
  product: string; // e.g. MNQ, matches instruments.symbol
  side: Side;
  qty: number;
  price: number;
  fee: number; // total commission for this fill
  executedAt: string; // ISO 8601, UTC
}

export type ParseResult = { ok: true; fills: ParsedFill[] } | { ok: false; error: string };

const REQUIRED = ["Fill ID", "_timestamp", "B/S", "Quantity", "Price", "Contract", "Product", "Account"];

/** Tell the user which report they uploaded when it is not the Fills report. */
function wrongReportHint(header: string[]): string | null {
  const has = (h: string) => header.includes(h);
  if (has("Status") && has("Order ID")) return "This looks like the Orders report.";
  if (has("buyFillId") && has("pnl")) return "This looks like the Performance report.";
  if (has("Position ID")) return "This looks like the Position History report.";
  return null;
}

/** Parse a Tradovate "Fills" CSV (Account Reports → Fills → Download CSV). */
export function parseTradovateFills(text: string): ParseResult {
  const rows = parseCsv(text);
  if (rows.length === 0) return { ok: false, error: "The file is empty." };

  const header = rows[0].map((h) => h.trim());
  const col = (name: string) => header.indexOf(name);
  const missing = REQUIRED.filter((h) => col(h) === -1);
  if (missing.length) {
    const hint = wrongReportHint(header);
    return {
      ok: false,
      error: `${hint ? `${hint} ` : ""}Export the Fills report from Tradovate (Account Reports → Fills → Download CSV). Missing columns: ${missing.join(", ")}.`,
    };
  }

  const idx = {
    id: col("Fill ID"),
    ts: col("_timestamp"),
    side: col("B/S"),
    qty: col("Quantity"),
    price: col("Price"),
    contract: col("Contract"),
    product: col("Product"),
    account: col("Account"),
    fee: col("commission"), // optional
  };

  const fills: ParsedFill[] = [];
  const seen = new Set<string>();
  const errors: string[] = [];

  rows.slice(1).forEach((r, n) => {
    const line = n + 2;
    const get = (i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
    const bad = (msg: string) => errors.push(`Line ${line}: ${msg}`);

    const externalId = get(idx.id);
    const sideText = get(idx.side).toLowerCase();
    const qty = Number(get(idx.qty));
    const price = Number(get(idx.price));
    const feeText = get(idx.fee);
    const fee = feeText === "" ? 0 : Number(feeText);
    // _timestamp looks like "2026-11-18 14:40:19.316Z" (UTC). The plain "Timestamp" column is in a local zone.
    const when = new Date(get(idx.ts).replace(" ", "T"));

    if (!externalId) return bad("missing Fill ID");
    if (seen.has(externalId)) return bad(`duplicate Fill ID ${externalId}`);
    if (sideText !== "buy" && sideText !== "sell") return bad(`unknown side "${get(idx.side)}"`);
    if (!Number.isInteger(qty) || qty <= 0) return bad(`invalid quantity "${get(idx.qty)}"`);
    if (!Number.isFinite(price) || price <= 0) return bad(`invalid price "${get(idx.price)}"`);
    if (!Number.isFinite(fee) || fee < 0) return bad(`invalid commission "${feeText}"`);
    if (Number.isNaN(when.getTime())) return bad(`invalid timestamp "${get(idx.ts)}"`);
    if (!get(idx.product)) return bad("missing Product");

    seen.add(externalId);
    fills.push({
      externalId,
      account: get(idx.account),
      contract: get(idx.contract),
      product: get(idx.product),
      side: sideText,
      qty,
      price,
      fee,
      executedAt: when.toISOString(),
    });
  });

  if (errors.length) {
    const shown = errors.slice(0, 5).join("\n");
    const more = errors.length > 5 ? `\n…and ${errors.length - 5} more.` : "";
    return { ok: false, error: `${shown}${more}` };
  }
  if (fills.length === 0) return { ok: false, error: "The file has no fills." };
  return { ok: true, fills };
}
