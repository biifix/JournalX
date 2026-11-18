"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";
import type { DayPnl } from "@/lib/stats";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pad = (n: number) => String(n).padStart(2, "0");
const compact = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;

/**
 * Month grid of daily net P&L (Mon–Sun). Green = net gain, red = net loss, grey = no trades.
 * Sign and amount are printed in every colored cell, so color is never the only signal.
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
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells = Math.ceil((lead + daysInMonth) / 7) * 7;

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

      <div role="grid" aria-label={`Daily P&L, ${label}`} className="grid grid-cols-7 gap-1">
        {DOW.map((d) => (
          <div key={d} role="columnheader" className="py-1 text-center text-[11px] text-ink-3">
            {d}
          </div>
        ))}
        {Array.from({ length: cells }, (_, i) => {
          const dayNum = i - lead + 1;
          if (dayNum < 1 || dayNum > daysInMonth) return <div key={i} role="gridcell" className="h-[44px]" />;
          const key = `${ym}-${pad(dayNum)}`;
          const d = days[key];
          const tone = !d || d.net === 0 ? "bg-surface-2 text-ink-3" : d.net > 0 ? "bg-pos-soft text-pos" : "bg-neg-soft text-neg";
          return (
            <div
              key={i}
              role="gridcell"
              title={d ? `${key}: ${formatMoney(d.net)} across ${d.count} trade${d.count === 1 ? "" : "s"}` : `${key}: no trades`}
              className={`flex h-[44px] flex-col justify-between rounded-[4px] px-2 py-1 ${tone}`}
            >
              <span className="text-[10px] leading-none text-ink-3">{dayNum}</span>
              <span className="text-[12px] font-semibold leading-none tabular-nums">{d ? compact(d.net) : "—"}</span>
            </div>
          );
        })}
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
          <span>Net of fees</span>
        </span>
      </div>
    </div>
  );
}
