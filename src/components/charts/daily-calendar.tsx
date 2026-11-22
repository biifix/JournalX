"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";
import type { DayPnl } from "@/lib/stats";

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
export function DailyCalendar({ days, initialMonth }: { days: Record<string, DayPnl>; initialMonth: string }) {
  const [ym, setYm] = useState(initialMonth); // "YYYY-MM"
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
              return (
                <div
                  key={c}
                  role="gridcell"
                  title={
                    d
                      ? `${key}: ${formatMoney(d.net)} · ${trades(d.count)} · ${pct(d.wins, d.count)} win rate`
                      : `${key}: no trades`
                  }
                  className={`flex h-[64px] flex-col justify-between rounded-[4px] px-2 py-1.5 ${toneOf(d?.net ?? null)}`}
                >
                  <span className="text-[10px] leading-none text-ink-3">{dayNum}</span>
                  <span className="text-[13px] font-semibold leading-none tabular-nums">{d ? compact(d.net) : "—"}</span>
                  <span className="whitespace-nowrap text-[10px] leading-none text-ink-2 tabular-nums">
                    {d ? `${trades(d.count)} · ${pct(d.wins, d.count)}` : "\u00a0"}
                  </span>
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
          <span>Net of fees · win rate = winning trades ÷ trades closed</span>
        </span>
      </div>
    </div>
  );
}
