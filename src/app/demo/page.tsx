"use client";

import { useState } from "react";
import { EquityCurve } from "@/components/charts/equity-curve";
import { BarBreakdown } from "@/components/charts/bar-breakdown";
import { computeStats, equityCurve, groupStats, type ClosedTrade } from "@/lib/stats";
import { formatMoney, formatPct, formatR } from "@/lib/format";
import "./demo.css";

const symbols = ["All", "MNQ", "MES"];
const setups = ["Opening range", "Pullback", "Reversal"];
const notes = [
  "Waited for the opening range to form. The first break failed, so I recorded the second attempt separately.",
  "Marked the level before the session and waited for the retest. Review the exit timing against the original plan.",
  "Entered before the candle closed. Flagged this trade for a review of entry timing.",
];

// Fixed examples keep the demo reproducible and independent of the journal.
const trades = [65,-40,120,35,-95,145,-25,80,55,-70,-45,160,75,-35,90,-85,115,30,-55,140,-60,95,70,-30].map(
  (netPnl, i) => {
    const date = "2026-11-" + String([2,3,4,5,6,9,10,11,12,13,16,17][Math.floor(i / 2)]).padStart(2, "0");
    const hour = i % 2 ? "18" : "16";
    return {
      id: String(i + 1), symbol: symbols[1 + Math.floor(i / 2) % 2],
      openedAt: date + "T" + hour + ":05:00Z", closedAt: date + "T" + hour + ":20:00Z",
      netPnl, rMultiple: netPnl / 100,
      tags: [{kind: "setup", name: setups[i % 3]}],
      note: notes[i % 3],
    } satisfies ClosedTrade & {note: string};
  });

export default function Demo() {
  const [symbol, setSymbol] = useState("All");
  const [selected, setSelected] = useState("");
  const rows = trades.filter(t => symbol === "All" || t.symbol === symbol);
  const stats = computeStats(rows);
  const trade = rows.find(t => t.id === selected) ?? rows[rows.length - 1];
  const groups = groupStats(rows, t => t.tags.map(tag => tag.name)).map(({key, stats}) => ({
    key, net: stats.netPnl, count: stats.count, winRate: stats.winRate, avgR: stats.avgR,
  }));
  const tiles = [
    ["Net P&L", formatMoney(stats.netPnl), "After fees · USD"],
    ["Win rate", formatPct(stats.winRate), stats.wins + " wins / " + stats.count + " trades"],
    ["Profit factor", stats.profitFactor?.toFixed(2) ?? "—", "Gross profit / gross loss"],
    ["Average R", formatR(stats.avgR), "$100 planned risk per trade"],
  ];

  return <main className="jx">
    <header><strong>JournalX</strong><span>Read-only demo · Synthetic trades</span></header>
    <div className="jx-row">
      <div><h1>Dashboard</h1><p>2–17 November 2026 · Chicago time</p></div>
      <div role="group" aria-label="Instrument">{symbols.map(s =>
        <button key={s} aria-pressed={symbol === s} onClick={() => {setSymbol(s); setSelected("");}}>{s}</button>
      )}</div>
    </div>
    <div className="jx-stats" aria-live="polite">{tiles.map(([title, value, sub]) =>
      <section key={title}><p>{title}</p><strong>{value}</strong><small>{sub}</small></section>
    )}</div>
    <section><h2>Cumulative P&amp;L</h2><EquityCurve points={equityCurve(rows)} /></section>
    <div className="jx-split">
      <section><h2>By setup</h2><p>Net result across the selected trades</p>
        <BarBreakdown rows={groups} label="Net P&L by setup" />
      </section>
      <section><h2>Trade review</h2>
        <label>Trade
          <select value={trade.id} onChange={e => setSelected(e.target.value)}>
            {rows.map(t => <option key={t.id} value={t.id}>#{t.id} · {t.symbol} · Nov {t.closedAt.slice(8,10)} · {formatMoney(t.netPnl)}</option>)}
          </select>
        </label>
        <div aria-live="polite"><b>{trade.tags[0].name} · {formatR(trade.rMultiple)}</b><p>{trade.note}</p></div>
      </section>
    </div>
  </main>;
}
