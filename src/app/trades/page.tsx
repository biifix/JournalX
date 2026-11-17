import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatMoney, formatR, pnlClass } from "@/lib/format";
import { TagBadges } from "@/components/tag-badges";
import type { Tag, TradeSummary } from "@/lib/types";

export const metadata = { title: "Trades · JournalX" };

async function TradeTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trade_summary")
    .select(
      "id, symbol, direction, entry_qty, avg_entry, avg_exit, opened_at, is_closed, net_pnl, r_multiple",
    )
    .order("opened_at", { ascending: false, nullsFirst: false })
    .returns<TradeSummary[]>();

  if (error) return <p role="alert">Couldn&apos;t load trades: {error.message}</p>;

  const { data: links } = await supabase
    .from("trade_tags")
    .select("trade_id, tags(kind, name)")
    .returns<{ trade_id: string; tags: Pick<Tag, "kind" | "name"> | null }[]>();
  const tagsByTrade = new Map<string, Pick<Tag, "kind" | "name">[]>();
  for (const l of links ?? []) {
    if (!l.tags) continue;
    tagsByTrade.set(l.trade_id, [...(tagsByTrade.get(l.trade_id) ?? []), l.tags]);
  }

  if (!data?.length)
    return (
      <p className="text-neutral-500">
        No trades yet.{" "}
        <Link href="/trades/new" className="underline">
          Log your first one
        </Link>
        .
      </p>
    );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-400 text-left">
            <th className="py-2 pr-4">Opened</th>
            <th className="pr-4">Symbol</th>
            <th className="pr-4">Side</th>
            <th className="pr-4 text-right">Qty</th>
            <th className="pr-4 text-right">Entry</th>
            <th className="pr-4 text-right">Exit</th>
            <th className="pr-4">Tags</th>
            <th className="pr-4 text-right">Net P&amp;L</th>
            <th className="text-right">R</th>
          </tr>
        </thead>
        <tbody>
          {data.map((t) => (
            <tr key={t.id} className="border-b border-neutral-800/30">
              <td className="py-2 pr-4">
                <Link href={`/trades/${t.id}`} className="underline">
                  {formatDateTime(t.opened_at)}
                </Link>
              </td>
              <td className="pr-4">{t.symbol}</td>
              <td className="pr-4 capitalize">{t.direction}</td>
              <td className="pr-4 text-right">{t.entry_qty}</td>
              <td className="pr-4 text-right">{t.avg_entry ?? "—"}</td>
              <td className="pr-4 text-right">
                {t.is_closed ? t.avg_exit : <span className="text-neutral-500">open</span>}
              </td>
              <td className="pr-4">
                <TagBadges tags={tagsByTrade.get(t.id) ?? []} />
              </td>
              <td className={`pr-4 text-right ${pnlClass(t.net_pnl)}`}>
                {formatMoney(t.net_pnl)}
              </td>
              <td className={`text-right ${pnlClass(t.r_multiple)}`}>
                {formatR(t.r_multiple)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TradesPage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-8">
      <Link href="/" className="text-sm text-neutral-500">
        ← Home
      </Link>
      <div className="mb-6 mt-2 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Trades</h1>
        <Link href="/trades/new" className="rounded border border-neutral-400 px-3 py-1.5 text-sm">
          New trade
        </Link>
      </div>
      <Suspense fallback={<p>Loading…</p>}>
        <TradeTable />
      </Suspense>
    </main>
  );
}
