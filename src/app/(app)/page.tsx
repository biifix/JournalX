import { Suspense } from "react";
import Link from "next/link";
import { BarBreakdown, type BreakdownRow } from "@/components/charts/bar-breakdown";
import { DailyCalendar } from "@/components/charts/daily-calendar";
import { EquityCurve } from "@/components/charts/equity-curve";
import { TodayBias } from "@/components/today-bias";
import { RangePicker } from "@/components/range-picker";
import { Card, PageHeader, SideBadge, buttonPrimary } from "@/components/ui";
import { formatDateTime, formatMoney, formatPct, formatR, pnlClass } from "@/lib/format";
import {
  WEEKDAYS,
  computeStats,
  dailyPnl,
  equityCurve,
  exchangeDay,
  exchangeWeekday,
  groupByDay,
  groupStats,
  resolveRange,
  type ClosedTrade,
  type Group,
} from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";
import type { Tag } from "@/lib/types";

export const metadata = { title: "Dashboard · JournalX" };

const ROW_LIMIT = 1000; // PostgREST's default max rows per request
const RECENT = 5;

function StatTile({ label, value, sub, cls = "" }: { label: string; value: string; sub?: string; cls?: string }) {
  return (
    <div className="rounded-[9px] border border-line bg-surface p-[17px]">
      <div className="text-[12px] font-medium text-ink-2">{label}</div>
      <div className={`mt-2 text-[28px] font-semibold leading-none tabular-nums ${cls}`}>{value}</div>
      {sub && <div className="mt-3 text-[11px] text-ink-3">{sub}</div>}
    </div>
  );
}

function TableView({ children, summary = "Table view" }: { children: React.ReactNode; summary?: string }) {
  return (
    <details className="mt-4 text-xs text-ink-2">
      <summary className="cursor-pointer">{summary}</summary>
      {children}
    </details>
  );
}

function BreakdownCard({
  title,
  note,
  groups,
  order,
  empty,
}: {
  title: string;
  note?: string;
  groups: Group[];
  order: "value" | "weekday";
  empty: string;
}) {
  const rows: BreakdownRow[] = groups
    .map((g) => ({
      key: g.key,
      net: g.stats.netPnl,
      count: g.stats.count,
      winRate: g.stats.winRate,
      avgR: g.stats.avgR,
    }))
    .sort((a, b) =>
      order === "weekday"
        ? WEEKDAYS.indexOf(a.key as (typeof WEEKDAYS)[number]) - WEEKDAYS.indexOf(b.key as (typeof WEEKDAYS)[number])
        : b.net - a.net,
    );

  return (
    <Card title={title} subtitle={note}>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-3">{empty}</p>
      ) : (
        <>
          <BarBreakdown rows={rows} label={`${title}: net P&L`} />
          <TableView>
            <table className="mt-2 w-full tabular-nums">
              <thead>
                <tr className="text-left text-ink-3">
                  <th className="py-1 font-normal">Name</th>
                  <th className="text-right font-normal">Trades</th>
                  <th className="text-right font-normal">Win rate</th>
                  <th className="text-right font-normal">Avg R</th>
                  <th className="text-right font-normal">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-t border-line">
                    <td className="py-1">{r.key}</td>
                    <td className="text-right">{r.count}</td>
                    <td className="text-right">{formatPct(r.winRate)}</td>
                    <td className="text-right">{formatR(r.avgR)}</td>
                    <td className="text-right">{formatMoney(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableView>
        </>
      )}
    </Card>
  );
}

const addTrade = (
  <Link href="/trades/new" className={buttonPrimary}>
    + Add Trade
  </Link>
);

type SearchParams = Promise<{ from?: string | string[]; to?: string | string[] }>;

async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const supabase = await createClient(); // dynamic: awaits connection() before any Date use
  const now = new Date();
  const range = resolveRange(params);
  const today = exchangeDay(now.toISOString());

  let query = supabase
    .from("trade_summary")
    .select("id, symbol, direction, opened_at, closed_at, net_pnl, r_multiple")
    .eq("is_closed", true)
    .order("closed_at", { ascending: false })
    .limit(ROW_LIMIT);
  if (range.start) query = query.gte("closed_at", range.start.toISOString());
  if (range.end) query = query.lt("closed_at", range.end.toISOString());

  const [{ data, error }, { data: links }, { count: openCount }] = await Promise.all([
    query,
    supabase
      .from("trade_tags")
      .select("trade_id, tags(kind, name)")
      .returns<{ trade_id: string; tags: Pick<Tag, "kind" | "name"> | null }[]>(),
    supabase.from("trade_summary").select("id", { count: "exact", head: true }).eq("is_closed", false),
  ]);

  if (error) return <p role="alert">Couldn&apos;t load trades: {error.message}</p>;

  const tagsByTrade = new Map<string, ClosedTrade["tags"]>();
  for (const l of links ?? []) {
    if (l.tags) tagsByTrade.set(l.trade_id, [...(tagsByTrade.get(l.trade_id) ?? []), l.tags]);
  }

  const directions = new Map<string, "long" | "short">();
  const trades: ClosedTrade[] = (data ?? []).map((t) => {
    directions.set(t.id as string, t.direction as "long" | "short");
    return {
      id: t.id as string,
      symbol: t.symbol as string,
      openedAt: t.opened_at as string,
      closedAt: t.closed_at as string,
      netPnl: Number(t.net_pnl),
      rMultiple: t.r_multiple == null ? null : Number(t.r_multiple),
      tags: tagsByTrade.get(t.id as string) ?? [],
    };
  });

  const stats = computeStats(trades);
  const truncated = trades.length >= ROW_LIMIT;
  const points = equityCurve(trades);
  const days = dailyPnl(trades);
  const dayTrades = groupByDay(
    trades.map((t) => ({
      id: t.id,
      symbol: t.symbol,
      direction: directions.get(t.id) ?? ("long" as const),
      closedAt: t.closedAt,
      netPnl: t.netPnl,
      rMultiple: t.rMultiple,
    })),
  );
  // Newest first from the query, so trades[0] is the latest close; fall back to the current month.
  const initialMonth = exchangeDay(trades[0]?.closedAt ?? now.toISOString()).slice(0, 7);
  const recent = trades.slice(0, RECENT);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Your edge starts with an honest review."
        actions={
          <>
            <RangePicker from={range.from} to={range.to} today={today} />
            {addTrade}
          </>
        }
      />

      <div className="mb-6">
        <Suspense fallback={null}>
          <TodayBias />
        </Suspense>
      </div>

      {stats.count === 0 ? (
        <Card>
          <p className="text-ink-2">
            No closed trades {!range.from && !range.to ? "yet" : "in this range"}.{" "}
            <Link href="/trades/new" className="font-medium text-accent underline">
              Log a trade
            </Link>
            .
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {truncated && (
            <p className="text-xs text-ink-3" role="note">
              Showing the {ROW_LIMIT.toLocaleString()} most recent closed trades in this range.
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Net P&L" value={formatMoney(stats.netPnl)} cls={pnlClass(stats.netPnl)} sub="After commissions & fees" />
            <StatTile
              label="Win Rate"
              value={formatPct(stats.winRate)}
              sub={`${stats.wins} win${stats.wins === 1 ? "" : "s"} / ${stats.count} closed trade${stats.count === 1 ? "" : "s"}${
                openCount ? ` · ${openCount} still open` : ""
              }`}
            />
            <StatTile
              label="Profit Factor"
              value={stats.profitFactor != null ? stats.profitFactor.toFixed(2) : stats.grossProfit > 0 ? "∞" : "—"}
              sub="Gross profit / gross loss"
            />
            <StatTile label="Average R" value={formatR(stats.avgR)} cls={pnlClass(stats.avgR)} sub="Average risk-adjusted return" />
          </div>

          <Card title="Cumulative P&L" subtitle="Steady progress, one trade at a time.">
            <EquityCurve points={points} />
            <TableView>
              <table className="mt-2 w-full tabular-nums">
                <thead>
                  <tr className="text-left text-ink-3">
                    <th className="py-1 font-normal">#</th>
                    <th className="font-normal">Symbol</th>
                    <th className="text-right font-normal">Trade P&amp;L</th>
                    <th className="text-right font-normal">Cumulative</th>
                    <th className="text-right font-normal">Cumulative R</th>
                  </tr>
                </thead>
                <tbody>
                  {points.slice(1).map((p) => (
                    <tr key={p.n} className="border-t border-line">
                      <td className="py-1">{p.n}</td>
                      <td>{p.symbol}</td>
                      <td className="text-right">{formatMoney(p.pnl)}</td>
                      <td className="text-right">{formatMoney(p.cumulative)}</td>
                      <td className="text-right">{formatR(p.cumulativeR)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableView>
          </Card>

          <Card title="Daily P&L" subtitle="Net result of the trades that closed each day (Chicago time).">
            <DailyCalendar days={days} trades={dayTrades} initialMonth={initialMonth} />
          </Card>

          <Card
            title="Recent trades"
            action={
              <Link href="/trades" className="text-[12px] font-medium text-accent">
                View all trades →
              </Link>
            }
          >
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13px]">
                <thead>
                  <tr className="bg-surface-2 text-left text-[11px] text-ink-3">
                    <th className="px-5 py-2 font-medium">Close date</th>
                    <th className="font-medium">Symbol</th>
                    <th className="font-medium">Side</th>
                    <th className="font-medium">Setup</th>
                    <th className="text-right font-medium">Net P&amp;L</th>
                    <th className="text-right font-medium">R-multiple</th>
                    <th className="px-5 text-right font-medium">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((t) => (
                    <tr key={t.id} className="border-t border-line">
                      <td className="px-5 py-3 text-ink-2">{formatDateTime(t.closedAt)}</td>
                      <td className="font-semibold">{t.symbol}</td>
                      <td>
                        <SideBadge direction={directions.get(t.id) ?? "long"} />
                      </td>
                      <td className="text-ink-2">
                        {t.tags.filter((g) => g.kind === "setup").map((g) => g.name).join(", ") || "—"}
                      </td>
                      <td className={`text-right font-semibold tabular-nums ${pnlClass(t.netPnl)}`}>{formatMoney(t.netPnl)}</td>
                      <td className="text-right tabular-nums">{formatR(t.rMultiple)}</td>
                      <td className="px-5 text-right">
                        <Link href={`/trades/${t.id}`} className="font-medium text-accent">
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-ink-3">
              Showing {recent.length} of {stats.count} closed trades · All times in Chicago (CT)
            </p>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownCard
              title="By setup"
              note="Net P&L of trades carrying each setup tag"
              groups={groupStats(trades, (t) => t.tags.filter((g) => g.kind === "setup").map((g) => g.name))}
              order="value"
              empty="No setup tags yet. Add them on a trade."
            />
            <BreakdownCard
              title="By mistake"
              note="What each mistake tag has cost or earned"
              groups={groupStats(trades, (t) => t.tags.filter((g) => g.kind === "mistake").map((g) => g.name))}
              order="value"
              empty="No mistake tags yet. Add them on a trade."
            />
            <BreakdownCard
              title="By weekday"
              note="Exchange time (Chicago), by trade open"
              groups={groupStats(trades, (t) => [exchangeWeekday(t.openedAt)])}
              order="weekday"
              empty="No trades."
            />
            <BreakdownCard
              title="By instrument"
              groups={groupStats(trades, (t) => [t.symbol])}
              order="value"
              empty="No trades."
            />
          </div>

          <p className="flex flex-wrap justify-between gap-2 text-[11px] text-ink-3">
            <span>A clear record. A more deliberate next trade.</span>
            <span>All amounts in USD · Net P&amp;L includes fees</span>
          </p>
        </div>
      )}
    </>
  );
}

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}
