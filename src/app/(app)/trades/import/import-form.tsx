"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Card, SideBadge, buttonPrimary, buttonSecondary, fieldClass } from "@/components/ui";
import { formatDateTime, formatMoney, pnlClass } from "@/lib/format";
import type { PlanStatus, PlanTrade } from "@/lib/import/plan";
import { commitImport, previewImport } from "./actions";

const STATUS: Record<PlanStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-accent-soft text-accent" },
  duplicate: { label: "Already imported", cls: "bg-surface-2 text-ink-3" },
  partial: { label: "Partly imported", cls: "bg-neg-soft text-neg" },
  unknown_instrument: { label: "Unknown instrument", cls: "bg-neg-soft text-neg" },
};

const num = (n: number | null) => (n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: 4 }));

export function ImportForm() {
  const [text, setText] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [plan, setPlan] = useState<PlanTrade[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ imported: number; skipped: number } | null>(null);
  const [pending, start] = useTransition();

  const fresh = plan?.filter((t) => t.status === "new") ?? [];
  const blocked = plan?.filter((t) => t.status === "partial" || t.status === "unknown_instrument") ?? [];
  const open = fresh.filter((t) => !t.isClosed).length;

  function onFile(file: File | undefined) {
    setPlan(null);
    setError(null);
    setDone(null);
    setText(null);
    setFileName(file?.name ?? "");
    if (!file) return;
    file.text().then((content) => {
      setText(content);
      start(async () => {
        const res = await previewImport(content);
        if ("error" in res) setError(res.error);
        else setPlan(res.plan);
      });
    });
  }

  function onImport() {
    if (!text) return;
    setError(null);
    start(async () => {
      const res = await commitImport(text);
      if ("error" in res) setError(res.error);
      else {
        setDone(res);
        setPlan(null);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Tradovate fills"
        subtitle="In Tradovate: Account Reports → Fills → pick a date range → Download CSV."
      >
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
          Fills CSV
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => onFile(e.target.files?.[0])}
            className={fieldClass}
          />
        </label>
        <p className="mt-3 text-[12px] text-ink-3">
          Times are read in UTC from the file and shown in Chicago time (CT). Fills are grouped into trades when your
          position goes back to flat. Importing the same file again will not create duplicates.
        </p>
        {pending && !plan && !done && (
          <p role="status" className="mt-3 text-[13px] text-ink-3">
            Reading {fileName}…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 whitespace-pre-line text-[13px] text-neg">
            {error}
          </p>
        )}
      </Card>

      {done && (
        <Card>
          <p role="status" className="text-[14px]">
            <span className="font-semibold text-pos">✓ Imported {done.imported} trade{done.imported === 1 ? "" : "s"}.</span>
            {done.skipped > 0 && ` ${done.skipped} skipped.`}
          </p>
          <div className="mt-4 flex gap-3">
            <Link href="/trades" className={buttonPrimary}>
              View trades
            </Link>
            <Link href="/" className={buttonSecondary}>
              Dashboard
            </Link>
          </div>
        </Card>
      )}

      {plan && (
        <Card
          title="Preview"
          subtitle={`${plan.length} trade${plan.length === 1 ? "" : "s"} found · ${fresh.length} new`}
          action={
            <button disabled={pending || fresh.length === 0} onClick={onImport} className={buttonPrimary}>
              {pending ? "Importing…" : `Import ${fresh.length} trade${fresh.length === 1 ? "" : "s"}`}
            </button>
          }
        >
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="bg-surface-2 text-left text-[11px] text-ink-3">
                  <th className="px-5 py-2 font-medium">Status</th>
                  <th className="font-medium">Opened</th>
                  <th className="font-medium">Contract</th>
                  <th className="font-medium">Side</th>
                  <th className="text-right font-medium">Qty</th>
                  <th className="text-right font-medium">Avg entry</th>
                  <th className="text-right font-medium">Avg exit</th>
                  <th className="text-right font-medium">Fees</th>
                  <th className="px-5 text-right font-medium">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {plan.map((t) => (
                  <tr key={t.fills[0].externalId} className={`border-t border-line ${t.status === "new" ? "" : "text-ink-3"}`}>
                    <td className="px-5 py-3">
                      <span className={`rounded-[4px] px-2 py-1 text-[11px] font-medium ${STATUS[t.status].cls}`}>
                        {STATUS[t.status].label}
                      </span>
                      {!t.isClosed && <span className="ml-2 text-[11px] text-ink-3">Open</span>}
                    </td>
                    <td className="tabular-nums">{formatDateTime(t.openedAt)}</td>
                    <td>{t.contract}</td>
                    <td>
                      <SideBadge direction={t.direction} />
                    </td>
                    <td className="text-right tabular-nums">{t.entryQty}</td>
                    <td className="text-right tabular-nums">{num(t.avgEntry)}</td>
                    <td className="text-right tabular-nums">{num(t.avgExit)}</td>
                    <td className="text-right tabular-nums">${t.fees.toFixed(2)}</td>
                    <td className={`px-5 text-right font-medium tabular-nums ${t.status === "new" ? pnlClass(t.netPnl) : ""}`}>
                      {formatMoney(t.netPnl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(blocked.length > 0 || open > 0) && (
            <ul className="mt-4 flex flex-col gap-1 text-[12px] text-ink-3">
              {blocked.some((t) => t.status === "unknown_instrument") && (
                <li>
                  Trades with an unknown instrument are skipped. Add the instrument first, then import again.
                </li>
              )}
              {blocked.some((t) => t.status === "partial") && (
                <li>
                  Partly imported trades are skipped so they don&apos;t end up with missing fills. Export a date range
                  that starts and ends when you are flat.
                </li>
              )}
              {open > 0 && (
                <li>
                  {open} trade{open === 1 ? " is" : "s are"} still open, so there is no P&amp;L yet. If the closing fills
                  fall outside this file, import a wider range instead.
                </li>
              )}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
