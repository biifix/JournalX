"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { SideBadge } from "@/components/ui";
import { formatClock, formatMoney, formatR, pnlClass } from "@/lib/format";
import type { DayPnl } from "@/lib/stats";

/** One closed trade as listed in a day's popup. */
export interface DayTrade {
  id: string;
  symbol: string;
  direction: "long" | "short";
  closedAt: string;
  netPnl: number;
  rMultiple: number | null;
}

const longDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
};

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad = (n: number) => String(n).padStart(2, "0");
const pct = (wins: number, count: number) => `${Math.round((wins / count) * 100)}%`;
const trades = (n: number) => `${n} trade${n === 1 ? "" : "s"}`;
const toneOf = (net: number | null) =>
  net == null || net === 0 ? "bg-surface-2 text-ink-3" : net > 0 ? "bg-pos-soft text-pos" : "bg-neg-soft text-neg";
const compact = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;

/**
 * Month grid of daily net P&L (Sun–Sat) with a weekly total at the end of each row. Each day shows its net P&L,
 * trade count and win rate. Green = net gain, red = net loss, grey = no trades. Sign and amount are printed in
 * every colored cell, so color is never the only signal.
 */
export function DailyCalendar({
  days,
  trades: tradesByDay,
  initialMonth,
}: {
  days: Record<string, DayPnl>;
  /** The trades behind each day, for the popup. Days without an entry are not clickable. */
  trades: Record<string, DayTrade[]>;
  initialMonth: string;
}) {
  const [ym, setYm] = useState(initialMonth); // "YYYY-MM"
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [year, month] = ym.split("-").map(Number);

  const step = (delta: number) => {
    const d = new Date(Date.UTC(year, month - 1 + delta, 1));
    setYm(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`);
  };

  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lead = first.getUTCDay(); // Sunday = 0
  const weeks = Math.ceil((lead + daysInMonth) / 7);

  const monthDays = Object.entries(days).filter(([k]) => k.startsWith(ym));
  const positive = monthDays.filter(([, d]) => d.net > 0).length;
  const negative = monthDays.filter(([, d]) => d.net < 0).length;
  const monthNet = monthDays.reduce((s, [, d]) => s + d.net, 0);
  const label = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(first);

  return (
    <div>
      <div className="mb-3 flex items-center justify-end gap-4 text-[13px]">
        <button type="button" aria-label="Previous month" onClick={() => step(-1)} className="rounded p-1 text-ink-2 hover:bg-surface-2">
          ‹
        </button>
        <span className="min-w-32 text-center font-medium" aria-live="polite">
          {label}
        </span>
        <button type="button" aria-label="Next month" onClick={() => step(1)} className="rounded p-1 text-ink-2 hover:bg-surface-2">
          ›
        </button>
      </div>

      {/* Eight columns (seven days + week total); scrolls sideways on narrow screens instead of crushing the cells. */}
      <div className="overflow-x-auto">
        <div role="grid" aria-label={`Daily P&L, ${label}`} className="grid min-w-[760px] grid-cols-[repeat(7,minmax(0,1fr))_minmax(0,1.1fr)] gap-1">
          {[...DOW, "Week"].map((d) => (
            <div key={d} role="columnheader" className="py-1 text-center text-[11px] text-ink-3">
              {d}
            </div>
          ))}
          {Array.from({ length: weeks }, (_, w) => {
            // The week total covers the days of this month shown in the row, so the rows add up to the month.
            const week = { net: 0, count: 0, wins: 0 };
            const row = Array.from({ length: 7 }, (_, c) => {
              const dayNum = w * 7 + c - lead + 1;
              if (dayNum < 1 || dayNum > daysInMonth) return <div key={c} role="gridcell" className="h-[64px]" />;
              const key = `${ym}-${pad(dayNum)}`;
              const d = days[key];
              if (d) {
                week.net += d.net;
                week.count += d.count;
                week.wins += d.wins;
              }
              const inner = (
                <>
                  <span className="text-[10px] leading-none text-ink-3">{dayNum}</span>
                  <span className="text-[13px] font-semibold leading-none tabular-nums">{d ? compact(d.net) : "—"}</span>
                  <span className="whitespace-nowrap text-[10px] leading-none text-ink-2 tabular-nums">
                    {d ? `${trades(d.count)} · ${pct(d.wins, d.count)}` : " "}
                  </span>
                </>
              );
              const cellBox = "flex h-full w-full flex-col justify-between rounded-[4px] px-2 py-1.5";
              if (d && tradesByDay[key]?.length) {
                return (
                  <div key={c} role="gridcell" className="h-[64px]">
                    <button
                      type="button"
                      onClick={() => setOpenDay(key)}
                      aria-haspopup="dialog"
                      title={`${key}: ${formatMoney(d.net)} · ${trades(d.count)} · ${pct(d.wins, d.count)} win rate. Click to list the trades.`}
                      aria-label={`${longDay(key)}: ${formatMoney(d.net)}, ${trades(d.count)}. Show trades`}
                      className={`${cellBox} cursor-pointer text-left transition hover:brightness-125 focus-visible:outline-accent ${toneOf(d.net)}`}
                    >
                      {inner}
                    </button>
                  </div>
                );
              }
              return (
                <div
                  key={c}
                  role="gridcell"
                  title={d ? `${key}: ${formatMoney(d.net)} · ${trades(d.count)}` : `${key}: no trades`}
                  className="h-[64px]"
                >
                  <div className={`${cellBox} ${toneOf(d?.net ?? null)}`}>{inner}</div>
                </div>
              );
            });
            const has = week.count > 0;
            return [
              ...row,
              <div
                key="week"
                role="gridcell"
                title={
                  has
                    ? `Week ${w + 1}: ${formatMoney(week.net)} · ${trades(week.count)} · ${pct(week.wins, week.count)} win rate`
                    : `Week ${w + 1}: no trades`
                }
                className={`flex h-[64px] flex-col justify-between rounded-[4px] border px-2 py-1.5 ${
                  has ? `${toneOf(week.net)} border-current/20` : "border-line text-ink-3"
                }`}
              >
                <span className="text-[10px] leading-none text-ink-3">Week {w + 1}</span>
                <span className="text-[13px] font-semibold leading-none tabular-nums">{has ? compact(week.net) : "—"}</span>
                <span className="whitespace-nowrap text-[10px] leading-none text-ink-2 tabular-nums">
                  {has ? `${trades(week.count)} · ${pct(week.wins, week.count)}` : "\u00a0"}
                </span>
              </div>,
            ];
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-3">
        <span>
          {monthDays.length} trading day{monthDays.length === 1 ? "" : "s"} · net {formatMoney(monthNet)}
        </span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="size-[7px] rounded-full bg-pos" aria-hidden />
            {positive} positive
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-[7px] rounded-full bg-neg" aria-hidden />
            {negative} negative
          </span>
          <span>Net of fees · win rate = winning trades ÷ trades closed · click a day to see its trades</span>
        </span>
      </div>

      {openDay && days[openDay] && tradesByDay[openDay] && (
        <DayDialog day={openDay} stats={days[openDay]} list={tradesByDay[openDay]} onClose={() => setOpenDay(null)} />
      )}
    </div>
  );
}

/** Modal list of one day's trades. A native <dialog> gives focus trapping, Esc to close and focus return for free. */
function DayDialog({
  day,
  stats,
  list,
  onClose,
}: {
  day: string;
  stats: DayPnl;
  list: DayTrade[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close(); // a click on the backdrop
      }}
      className="m-auto max-h-[85vh] w-[min(92vw,480px)] overflow-hidden rounded-[10px] border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-black/60"
    >
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h3 id={titleId} className="text-[15px] font-semibold">
              {longDay(day)}
            </h3>
            <p className="mt-1 text-[12px] text-ink-2 tabular-nums">
              <span className={`font-semibold ${pnlClass(stats.net)}`}>{formatMoney(stats.net)}</span> ·{" "}
              {trades(stats.count)} · {pct(stats.wins, stats.count)} win rate
            </p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="-m-1 rounded p-1 text-[18px] leading-none text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline-accent"
          >
            ×
          </button>
        </div>

        <ul className="overflow-y-auto">
          {list.map((t) => (
            <li key={t.id} className="border-t border-line first:border-t-0">
              <Link
                href={`/trades/${t.id}`}
                className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2 focus-visible:outline-accent"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold">{t.symbol}</span>
                    <SideBadge direction={t.direction} />
                  </div>
                  <div className="mt-1 text-[11px] text-ink-3">Closed {formatClock(t.closedAt)}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className={`text-[14px] font-semibold ${pnlClass(t.netPnl)}`}>{formatMoney(t.netPnl)}</div>
                  <div className="mt-1 text-[11px] text-ink-3">{formatR(t.rMultiple)}</div>
                </div>
                <span aria-hidden className="text-accent">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-[11px] text-ink-3">
          <Link href={`/daily/${day}`} className="font-medium text-accent">
            Daily bias for this day →
          </Link>
          <span className="mt-1 block">Net of fees · Chicago time · Trades open the trade review</span>
        </p>
      </div>
    </dialog>
  );
}
