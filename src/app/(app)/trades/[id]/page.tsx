import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatMoney, formatPrice, formatR, pnlClass } from "@/lib/format";
import type { ImageKind, TradeImage } from "@/components/trade-image-uploader";
import { cleanEmotions } from "@/lib/emotions";
import { TagBadges } from "@/components/tag-badges";
import { Card, PageHeader, SideBadge } from "@/components/ui";
import type { Execution, Tag, TradeSummary } from "@/lib/types";
import { DeleteButton, EditForm } from "./trade-actions";

export const metadata = { title: "Trade · JournalX" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-[13px]">
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function holdingTime(from: string | null, to: string | null): string {
  if (!from || !to) return "—";
  const mins = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  return [d && `${d}d`, (d || h) && `${h}h`, `${m}m`].filter(Boolean).join(" ");
}

async function TradeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: trade }, { data: fills }, { data: allTags }, { data: links }, { data: review }, { data: imageRows }, { data: auth }] = await Promise.all([
    supabase.from("trade_summary").select("*").eq("id", id).maybeSingle<TradeSummary>(),
    supabase
      .from("executions")
      .select("id, side, qty, price, fee, executed_at")
      .eq("trade_id", id)
      .order("executed_at")
      .returns<Execution[]>(),
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
    supabase.from("trade_tags").select("tag_id").eq("trade_id", id),
    supabase.from("trades").select("pros, cons, emotions, emotion_notes").eq("id", id).maybeSingle(),
    supabase.from("trade_images").select("id, kind, path").eq("trade_id", id).order("created_at"),
    supabase.auth.getUser(),
  ]);
  if (!trade) notFound();
  // The bucket is private, so each image is shown through a short-lived signed URL.
  const signed = imageRows?.length
    ? await supabase.storage.from("trade-images").createSignedUrls(
        imageRows.map((r) => r.path as string),
        3600,
      )
    : { data: [] };
  const urlByPath = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));
  const images: { pro: TradeImage[]; con: TradeImage[]; chart: TradeImage[] } = { pro: [], con: [], chart: [] };
  for (const r of imageRows ?? []) {
    const url = urlByPath.get(r.path as string);
    if (url) images[r.kind as ImageKind].push({ id: r.id as string, path: r.path as string, url });
  }
  const tags = allTags ?? [];
  const selectedTagIds = (links ?? []).map((l) => l.tag_id as string);
  const applied = tags.filter((t) => selectedTagIds.includes(t.id));
  const entrySide = trade.direction === "long" ? "buy" : "sell";
  const totalFillQty = (fills ?? []).reduce((s, f) => s + f.qty, 0);

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/trades", label: "Trades" }, { label: "Trade details" }]}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {trade.symbol}
            <SideBadge direction={trade.direction} />
            {!trade.is_closed && (
              <span className="rounded-[4px] bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent">Open</span>
            )}
          </span>
        }
        subtitle={
          <>
            {formatDateTime(trade.opened_at)}
            {trade.is_closed && ` → ${formatDateTime(trade.closed_at)}`}
          </>
        }
        actions={
          <dl className="flex gap-8">
            <div className="text-right">
              <dt className="text-[11px] text-ink-3">Net P&amp;L</dt>
              <dd className={`text-[32px] font-semibold leading-tight tabular-nums ${pnlClass(trade.net_pnl)}`}>
                {formatMoney(trade.net_pnl)}
              </dd>
            </div>
            <div className="border-l border-line pl-8 text-right">
              <dt className="text-[11px] text-ink-3">R-multiple</dt>
              <dd className={`text-[32px] font-semibold leading-tight tabular-nums ${pnlClass(trade.r_multiple)}`}>
                {formatR(trade.r_multiple)}
              </dd>
            </div>
          </dl>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="overflow-hidden rounded-[9px] border border-line bg-surface">
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <h2 className="text-[16px] font-semibold">Execution history</h2>
              <span className="text-[12px] text-ink-3">
                {(fills ?? []).length} fill{(fills ?? []).length === 1 ? "" : "s"} · {totalFillQty} contracts
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-[13px]">
                <thead>
                  <tr className="bg-surface-2 text-left text-[11px] text-ink-3">
                    <th className="px-5 py-2 font-medium">Time (CT)</th>
                    <th className="font-medium">Action</th>
                    <th className="text-right font-medium">Quantity</th>
                    <th className="text-right font-medium">Price</th>
                    <th className="px-5 text-right font-medium">Fees</th>
                  </tr>
                </thead>
                <tbody>
                  {(fills ?? []).map((f) => (
                    <tr key={f.id} className="border-t border-line">
                      <td className="px-5 py-3 text-ink-2">{formatDateTime(f.executed_at)}</td>
                      <td className="font-medium capitalize">
                        {f.side} to {f.side === entrySide ? "open" : "close"}
                      </td>
                      <td className="text-right tabular-nums">{f.qty}</td>
                      <td className="text-right tabular-nums">{formatPrice(f.price)}</td>
                      <td className="px-5 text-right tabular-nums">${Number(f.fee).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <Card title="Trade review" subtitle="The result tells you what happened. The review tells you what to repeat.">
            <EditForm
              id={trade.id}
              rating={trade.rating}
              notes={trade.notes}
              pros={review?.pros ?? null}
              cons={review?.cons ?? null}
              emotions={cleanEmotions(review?.emotions ?? [])}
              emotionNotes={review?.emotion_notes ?? null}
              userId={auth.user?.id ?? ""}
              images={images}
              tags={tags}
              selectedTagIds={selectedTagIds}
            />
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Trade facts">
            <dl className="divide-y divide-line">
              <Fact label="Position" value={`${trade.entry_qty} contracts · ${trade.direction === "long" ? "Long" : "Short"}`} />
              <Fact label="Average entry" value={formatPrice(trade.avg_entry)} />
              <Fact label="Average exit" value={formatPrice(trade.avg_exit)} />
              <Fact label="Initial stop" value={formatPrice(trade.planned_stop_price)} />
              <Fact label="Planned risk" value={trade.risk_amount == null ? "—" : `$${trade.risk_amount.toFixed(2)}`} />
              <Fact label="Holding time" value={holdingTime(trade.opened_at, trade.closed_at)} />
              <Fact label="Gross P&L" value={formatMoney(trade.gross_pnl)} />
              <Fact label="Total fees" value={`$${trade.fees.toFixed(2)}`} />
            </dl>
          </Card>

          <Card title="Strategy tags">
            {applied.length ? (
              <TagBadges tags={applied} />
            ) : (
              <p className="text-[13px] text-ink-3">No tags yet. Add them in the review.</p>
            )}
          </Card>

          <div>
            <DeleteButton id={trade.id} />
          </div>
        </div>
      </div>
    </>
  );
}

export default function TradePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
      <TradeDetail params={params} />
    </Suspense>
  );
}
