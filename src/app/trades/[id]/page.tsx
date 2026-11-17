import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatMoney, formatR, pnlClass } from "@/lib/format";
import { TagBadges } from "@/components/tag-badges";
import type { Execution, Tag, TradeSummary } from "@/lib/types";
import { DeleteButton, EditForm } from "./trade-actions";

export const metadata = { title: "Trade · JournalX" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Stat({ label, value, cls = "" }: { label: string; value: React.ReactNode; cls?: string }) {
  return (
    <div>
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className={`text-lg ${cls}`}>{value}</dd>
    </div>
  );
}

async function TradeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: trade }, { data: fills }, { data: allTags }, { data: links }] = await Promise.all([
    supabase.from("trade_summary").select("*").eq("id", id).maybeSingle<TradeSummary>(),
    supabase
      .from("executions")
      .select("id, side, qty, price, fee, executed_at")
      .eq("trade_id", id)
      .order("executed_at")
      .returns<Execution[]>(),
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
    supabase.from("trade_tags").select("tag_id").eq("trade_id", id),
  ]);
  if (!trade) notFound();
  const tags = allTags ?? [];
  const selectedTagIds = (links ?? []).map((l) => l.tag_id as string);
  const applied = tags.filter((t) => selectedTagIds.includes(t.id));

  return (
    <>
      <h1 className="mb-1 mt-2 text-2xl font-semibold">
        {trade.symbol} <span className="capitalize">{trade.direction}</span>
        {!trade.is_closed && (
          <span className="ml-3 rounded bg-neutral-500/20 px-2 py-0.5 text-sm font-normal">open</span>
        )}
      </h1>
      <p className="mb-3 text-sm text-neutral-500">
        {formatDateTime(trade.opened_at)}
        {trade.is_closed && ` → ${formatDateTime(trade.closed_at)}`}
      </p>
      <TagBadges tags={applied} className="mb-6" />

      <dl className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Net P&L" value={formatMoney(trade.net_pnl)} cls={pnlClass(trade.net_pnl)} />
        <Stat label="Gross P&L" value={formatMoney(trade.gross_pnl)} />
        <Stat label="R-multiple" value={formatR(trade.r_multiple)} cls={pnlClass(trade.r_multiple)} />
        <Stat label="Risk" value={trade.risk_amount == null ? "—" : `$${trade.risk_amount.toFixed(2)}`} />
        <Stat label="Contracts" value={trade.entry_qty} />
        <Stat label="Avg entry" value={trade.avg_entry ?? "—"} />
        <Stat label="Avg exit" value={trade.avg_exit ?? "—"} />
        <Stat label="Fees" value={`$${trade.fees.toFixed(2)}`} />
      </dl>

      <h2 className="mb-2 font-semibold">Fills</h2>
      <table className="mb-8 w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-400 text-left">
            <th className="py-2">Time</th>
            <th>Side</th>
            <th className="text-right">Qty</th>
            <th className="text-right">Price</th>
            <th className="text-right">Fee</th>
          </tr>
        </thead>
        <tbody>
          {(fills ?? []).map((f) => (
            <tr key={f.id} className="border-b border-neutral-800/30">
              <td className="py-2">{formatDateTime(f.executed_at)}</td>
              <td className="capitalize">{f.side}</td>
              <td className="text-right">{f.qty}</td>
              <td className="text-right">{f.price}</td>
              <td className="text-right">{f.fee}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mb-2 font-semibold">Review</h2>
      <EditForm
        id={trade.id}
        rating={trade.rating}
        notes={trade.notes}
        tags={tags}
        selectedTagIds={selectedTagIds}
      />

      <div className="mt-10 border-t border-neutral-500/30 pt-6">
        <DeleteButton id={trade.id} />
      </div>
    </>
  );
}

export default function TradePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl p-8">
      <Link href="/trades" className="text-sm text-neutral-500">
        ← Trades
      </Link>
      <Suspense fallback={<p className="mt-4">Loading…</p>}>
        <TradeDetail params={params} />
      </Suspense>
    </main>
  );
}
