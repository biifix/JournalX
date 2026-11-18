"use client";

import { useId, useRef, useState } from "react";
import { formatAxisMoney, formatDateTime, formatMoney, formatR } from "@/lib/format";
import { niceTicks, type EquityPoint } from "@/lib/stats";

const W = 1100;
const H = 260;
const M = { top: 16, right: 24, bottom: 28, left: 52 };

type Mode = "usd" | "r";

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric" }).format(
    new Date(iso),
  );

/**
 * Cumulative net P&L by closed trade (USD or R-multiple). Crosshair + tooltip on hover/focus,
 * arrow keys step through trades.
 */
export function EquityCurve({ points }: { points: EquityPoint[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const gradId = useId();
  const [mode, setMode] = useState<Mode>("usd");
  const [active, setActive] = useState<number | null>(null);

  const val = (p: EquityPoint) => (mode === "usd" ? p.cumulative : p.cumulativeR);
  const fmt = (v: number) => (mode === "usd" ? formatMoney(v) : formatR(v));
  const fmtAxis = (v: number) => (mode === "usd" ? formatAxisMoney(v) : `${v}R`);

  const last = points.length - 1;
  const values = points.map(val);
  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4);
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];

  const x = (n: number) => M.left + (last === 0 ? 0 : (n / last) * (W - M.left - M.right));
  const y = (v: number) => M.top + (1 - (v - yMin) / (yMax - yMin)) * (H - M.top - M.bottom);

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.n).toFixed(1)},${y(val(p)).toFixed(1)}`).join(" ");
  const area = `${line} L${x(last).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;

  const xTickCount = Math.min(last, 5);
  const xTicks = Array.from(
    new Set(Array.from({ length: xTickCount + 1 }, (_, i) => Math.round((i / Math.max(xTickCount, 1)) * last))),
  );
  const xLabel = (n: number) => {
    const p = points[n];
    // Point 0 is the zero baseline; label it with the first trade's day.
    const iso = n === 0 ? points[1]?.closedAt : p.closedAt;
    return iso ? shortDate(iso) : "Start";
  };

  function nearest(clientX: number): number {
    const rect = ref.current!.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * W;
    const frac = (vx - M.left) / (W - M.left - M.right);
    return Math.min(last, Math.max(0, Math.round(frac * last)));
  }

  const p = active == null ? null : points[active];
  const endLabel = fmt(values[last]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-end gap-5">
        <span className="flex items-center gap-2 text-[11px] text-ink-2">
          <span className="inline-block size-[7px] rounded-full bg-accent" aria-hidden />
          Net P&amp;L
        </span>
        <div role="group" aria-label="Chart unit" className="flex rounded-[6px] border border-line bg-surface-2 p-0.5 text-[11px]">
          {(["usd", "r"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-[5px] px-3 py-1.5 font-medium ${
                mode === m ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"
              }`}
            >
              {m === "usd" ? "USD" : "R-multiple"}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg
          ref={ref}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Cumulative ${mode === "usd" ? "net P&L" : "R-multiple"} over ${last} closed trades, ending at ${endLabel}. Use the left and right arrow keys to inspect each trade.`}
          tabIndex={0}
          className="h-auto w-full touch-none rounded outline-offset-4"
          onPointerMove={(e) => setActive(nearest(e.clientX))}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onFocus={() => setActive((a) => a ?? last)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? last) - 1));
            else if (e.key === "ArrowRight") setActive((a) => Math.min(last, (a ?? last) + 1));
            else if (e.key === "Escape") setActive(null);
            else return;
            e.preventDefault();
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
              <text x={M.left - 10} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--ink-3)">
                {fmtAxis(t)}
              </text>
            </g>
          ))}
          {xTicks.map((n) => (
            <text key={n} x={x(n)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--ink-3)">
              {xLabel(n)}
            </text>
          ))}

          <path d={area} fill={`url(#${gradId})`} />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          <circle cx={x(last)} cy={y(values[last])} r={3.5} fill="var(--accent)" />

          {p && (
            <g pointerEvents="none">
              <line x1={x(p.n)} x2={x(p.n)} y1={M.top} y2={H - M.bottom} stroke="var(--line-strong)" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={x(p.n)} cy={y(val(p))} r={4.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
            </g>
          )}
        </svg>

        {/* End-value chip (design: pill at the top right of the plot), hidden while inspecting */}
        {!p && (
          <div
            className="pointer-events-none absolute right-2 top-0 rounded-[5px] bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent"
            aria-hidden
          >
            {endLabel}
          </div>
        )}

        {p && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-44 rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-md"
            style={{
              left: `${(x(p.n) / W) * 100}%`,
              transform: `translateX(${p.n > last / 2 ? "calc(-100% - 12px)" : "12px"})`,
            }}
          >
            <div className="text-ink-3">
              {p.n === 0 ? "Start" : `Trade #${p.n} · ${p.symbol} · ${formatDateTime(p.closedAt)}`}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-0.5 w-3 bg-accent" aria-hidden />
              <span className="text-sm font-semibold text-ink">{fmt(val(p))}</span>
              <span className="text-ink-3">cumulative</span>
            </div>
            {p.n > 0 && (
              <div className="mt-0.5 text-ink-3">
                This trade <span className="text-ink">{mode === "usd" ? formatMoney(p.pnl) : formatR(p.r)}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
