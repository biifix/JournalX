"use client";

import { useRef, useState } from "react";
import { formatMoney, formatPct, formatR } from "@/lib/format";

export interface BreakdownRow {
  key: string;
  net: number;
  count: number;
  winRate: number | null;
  avgR: number | null;
}

const BAR = 16; // px thickness (cap is 24)

/**
 * Diverging horizontal bars of net P&L per group: blue to the right of the zero baseline
 * for gains, red to the left for losses. Value printed at the bar tip; full stats in the tooltip.
 */
export function BarBreakdown({ rows, label }: { rows: BreakdownRow[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);

  const maxPos = Math.max(0, ...rows.map((r) => r.net));
  const maxNeg = Math.max(0, ...rows.map((r) => -r.net));
  const m = Math.max(maxPos, maxNeg) || 1;
  // Leave room beyond each bar tip for its printed value.
  const padL = maxNeg > 0 ? 0.32 * m : 0;
  const padR = maxPos > 0 || maxNeg === 0 ? 0.32 * m : 0;
  const total = maxNeg + maxPos + padL + padR;
  const pct = (v: number) => ((v + maxNeg + padL) / total) * 100; // value -> % of track
  const zero = pct(0);

  function place(i: number, clientX: number, clientY: number) {
    const r = box.current!.getBoundingClientRect();
    setTip({ i, x: clientX - r.left, y: clientY - r.top });
  }

  const row = tip ? rows[tip.i] : null;

  return (
    <div ref={box} className="relative" role="list" aria-label={label} onPointerLeave={() => setTip(null)}>
      {rows.map((r, i) => {
        const tipPct = pct(r.net);
        const left = Math.min(zero, tipPct);
        const width = Math.abs(tipPct - zero);
        const hot = tip?.i === i;
        return (
          <div
            key={r.key}
            role="listitem"
            tabIndex={0}
            aria-label={`${r.key}: ${formatMoney(r.net)} net, ${r.count} trade${r.count === 1 ? "" : "s"}`}
            className="grid cursor-default grid-cols-[minmax(72px,190px)_1fr] items-center gap-3 rounded py-1 outline-offset-2"
            onPointerMove={(e) => place(i, e.clientX, e.clientY)}
            onFocus={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              place(i, b.left + b.width / 2, b.top + b.height / 2);
            }}
            onBlur={() => setTip(null)}
          >
            <span className="truncate text-sm text-[var(--ink-2)]" title={r.key}>
              {r.key}
            </span>
            <div className="relative" style={{ height: BAR }}>
              <div className="absolute inset-y-[-4px] w-px" style={{ left: `${zero}%`, background: "var(--line-strong)" }} aria-hidden />
              {width > 0 && (
                <div
                  className="absolute inset-y-0"
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                    background: r.net >= 0 ? "var(--pos)" : "var(--neg)",
                    borderRadius: r.net >= 0 ? "0 4px 4px 0" : "4px 0 0 4px",
                    opacity: tip && !hot ? 0.55 : 1,
                    transition: "opacity 120ms",
                  }}
                />
              )}
              <span
                className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-xs font-medium tabular-nums text-[var(--ink)]"
                style={r.net >= 0 ? { left: `calc(${tipPct}% + 6px)` } : { right: `calc(${100 - tipPct}% + 6px)` }}
              >
                {formatMoney(r.net)}
              </span>
            </div>
          </div>
        );
      })}

      {tip && row && (
        <div
          role="status"
          className="pointer-events-none absolute z-10 min-w-40 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs shadow-md"
          style={{ left: tip.x, top: tip.y, transform: "translate(12px, -110%)" }}
        >
          <div className="text-[var(--ink-2)]">{row.key}</div>
          <div className="mt-1 flex items-center gap-2">
            <span
              className="inline-block h-2 w-3 rounded-sm"
              style={{ background: row.net >= 0 ? "var(--pos)" : "var(--neg)" }}
              aria-hidden
            />
            <span className="text-sm font-semibold text-[var(--ink)]">{formatMoney(row.net)}</span>
          </div>
          <div className="mt-0.5 text-[var(--ink-2)]">
            {row.count} trade{row.count === 1 ? "" : "s"} · {formatPct(row.winRate)} win · {formatR(row.avgR)} avg
          </div>
        </div>
      )}
    </div>
  );
}
