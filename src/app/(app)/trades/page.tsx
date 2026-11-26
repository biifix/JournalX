import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatMoney, formatPrice, formatR, pnlClass } from "@/lib/format";
import { TagBadges } from "@/components/tag-badges";
import { TagFilter } from "@/components/tag-filter";
import { matchesTagFilter, parseTagParam } from "@/lib/tag-filter";
import { Card, PageHeader, SideBadge, buttonPrimary, buttonSecondary } from "@/components/ui";
import type { Tag, TradeSummary } from "@/lib/types";

export const metadata = { title: "Trades · JournalX" };

type SearchParams = Promise<{ tag?: string | string[] }>;

async function TradeTable({ searchParams }: { searchParams: SearchParams }) {
  const chosen = parseTagParam((await searchParams).tag);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trade_summary")
    .select(
      "id, symbol, direction, entry_qty, avg_entry, avg_exit, opened_at, is_closed, net_pnl, r_multiple",
    )
    .order("opened_at", { ascending: false, nullsFirst: false })
    .returns<TradeSummary[]>();

  if (error) return <p role="alert">Couldn&apos;t load trades: {error.message}</p>;

  const [{ data: links }, { data: allTags }] = await Promise.all([
    supabase
      .from("trade_tags")
      .select("trade_id, tags(id, kind, name)")
      .returns<{ trade_id: string; tags: Tag | null }[]>(),
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
  ]);
  const tagsByTrade = new Map<string, Tag[]>();
  for (const l of links ?? []) {
    if (!l.tags) continue;
    tagsByTrade.set(l.trade_id, [...(tagsByTrade.get(l.trade_id) ?? []), l.tags]);
  }
  const kindOf = new Map((allTags ?? []).map((t) => [t.id, t.kind]));
  const picked = {
    setup: chosen.filter((id) => kindOf.get(id) === "setup"),
    mistake: chosen.filter((id) => kindOf.get(id) === "mistake"),
  };
  const shown = data?.filter((t) => matchesTagFilter(new Set((tagsByTrade.get(t.id) ?? []).map((g) => g.id)), picked)) ?? [];

  if (!data?.length)
    return (
      <Card>
        <p className="text-ink-2">
          No trades yet.{" "}
          <Link href="/trades/new" className="font-medium text-accent underline">
            Log your first one
          </Link>
          .
        </p>
      </Card>
    );

  return (
    <>
      <TagFilter tags={allTags ?? []} chosen={chosen} />
      <section className="overflow-hidden rounded-[9px] border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead>
              <tr className="bg-surface-2 text-left text-[11px] text-ink-3">
                <th className="px-5 py-2.5 font-medium">Opened</th>
                <th className="font-medium">Symbol</th>
                <th className="font-medium">Side</th>
                <th className="text-right font-medium">Qty</th>
                <th className="text-right font-medium">Entry</th>
                <th className="text-right font-medium">Exit</th>
                <th className="pl-6 font-medium">Tags</th>
                <th className="text-right font-medium">Net P&amp;L</th>
                <th className="px-5 text-right font-medium">R</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id} className="border-t border-line hover:bg-surface-2/50">
                  <td className="px-5 py-3">
                    <Link href={`/trades/${t.id}`} className="font-medium text-accent hover:underline">
                      {formatDateTime(t.opened_at)}
                    </Link>
                  </td>
                  <td className="font-semibold">{t.symbol}</td>
                  <td>
                    <SideBadge direction={t.direction} />
                  </td>
                  <td className="text-right tabular-nums">{t.entry_qty}</td>
                  <td className="text-right tabular-nums">{formatPrice(t.avg_entry)}</td>
                  <td className="text-right tabular-nums">
                    {t.is_closed ? formatPrice(t.avg_exit) : <span className="text-ink-3">open</span>}
                  </td>
                  <td className="pl-6">
                    <TagBadges tags={tagsByTrade.get(t.id) ?? []} />
                  </td>
                  <td className={`text-right font-semibold tabular-nums ${pnlClass(t.net_pnl)}`}>
                    {formatMoney(t.net_pnl)}
                  </td>
                  <td className={`px-5 text-right tabular-nums ${pnlClass(t.r_multiple)}`}>
                    {formatR(t.r_multiple)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && <p className="px-5 py-6 text-[13px] text-ink-3">No trades match these tags.</p>}
        <p className="border-t border-line px-5 py-3 text-[11px] text-ink-3">
          {chosen.length > 0 ? `${shown.length} of ${data.length}` : data.length} trade{data.length === 1 ? "" : "s"} · All times in Chicago (CT)
        </p>
      </section>
    </>
  );
}

export default function TradesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Trades"
        subtitle="Every trade you have logged, newest first."
        actions={
          <>
            <Link href="/tags" className={buttonSecondary}>
              Manage tags
            </Link>
            <Link href="/trades/import" className={buttonSecondary}>
              Import CSV
            </Link>
            <Link href="/trades/new" className={buttonPrimary}>
              + Add Trade
            </Link>
          </>
        }
      />
      <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
        <TradeTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}
