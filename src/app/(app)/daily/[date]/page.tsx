import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BiasBadge } from "@/components/bias-badge";
import type { DailyImageKind, TradeImage } from "@/components/trade-image-uploader";
import { Card, PageHeader, SideBadge } from "@/components/ui";
import { asBias, asOutcome } from "@/lib/daily";
import { formatClock, formatMoney, formatR, pnlClass } from "@/lib/format";
import { parseDay, resolveRange } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";
import { DailyForm } from "./daily-form";

export const metadata = { title: "Daily bias · JournalX" };

const longDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
};

async function Entry({ params }: { params: Promise<{ date: string }> }) {
  const day = parseDay((await params).date);
  if (!day) notFound();

  const supabase = await createClient();
  const window = resolveRange({ from: day, to: day });
  const [{ data: note }, { data: imageRows }, { data: auth }, { data: trades }] = await Promise.all([
    supabase.from("daily_notes").select("bias, note, key_levels, outcome, recap").eq("note_date", day).maybeSingle(),
    supabase.from("daily_images").select("id, kind, path").eq("note_date", day).order("created_at"),
    supabase.auth.getUser(),
    supabase
      .from("trade_summary")
      .select("id, symbol, direction, closed_at, net_pnl, r_multiple")
      .eq("is_closed", true)
      .gte("closed_at", window.start!.toISOString())
      .lt("closed_at", window.end!.toISOString())
      .order("closed_at"),
  ]);

  // The bucket is private, so each image is shown through a short-lived signed URL.
  const signed = imageRows?.length
    ? await supabase.storage.from("trade-images").createSignedUrls(
        imageRows.map((r) => r.path as string),
        3600,
      )
    : { data: [] };
  const urlByPath = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));
  const images: { bias: TradeImage[]; recap: TradeImage[] } = { bias: [], recap: [] };
  for (const r of imageRows ?? []) {
    const url = urlByPath.get(r.path as string);
    if (url) images[r.kind as DailyImageKind].push({ id: r.id as string, path: r.path as string, url });
  }

  const dayNet = (trades ?? []).reduce((s, t) => s + Number(t.net_pnl), 0);

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/daily", label: "Daily bias" }, { label: day }]}
        title={<span className="flex flex-wrap items-center gap-3">{longDay(day)}</span>}
        subtitle="Set your bias before the open. Review it after the close."
        actions={<BiasBadge bias={asBias(note?.bias)} />}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <DailyForm
            date={day}
            userId={auth.user?.id ?? ""}
            entry={{
              bias: asBias(note?.bias),
              note: (note?.note as string | undefined) ?? "",
              key_levels: (note?.key_levels as string | null | undefined) ?? null,
              outcome: asOutcome(note?.outcome),
              recap: (note?.recap as string | null | undefined) ?? null,
            }}
            images={images}
          />
        </Card>

        <Card
          title="Trades that day"
          subtitle="By close time, Chicago time."
          action={
            (trades ?? []).length > 0 && (
              <span className={`text-[14px] font-semibold tabular-nums ${pnlClass(dayNet)}`}>{formatMoney(dayNet)}</span>
            )
          }
          className="self-start"
        >
          {(trades ?? []).length === 0 ? (
            <p className="text-[13px] text-ink-3">No closed trades on this day.</p>
          ) : (
            <ul className="-mx-5 divide-y divide-line">
              {(trades ?? []).map((t) => (
                <li key={t.id as string}>
                  <Link href={`/trades/${t.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold">{t.symbol as string}</span>
                        <SideBadge direction={t.direction as "long" | "short"} />
                      </div>
                      <div className="mt-1 text-[11px] text-ink-3">Closed {formatClock(t.closed_at as string)}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className={`text-[14px] font-semibold ${pnlClass(Number(t.net_pnl))}`}>{formatMoney(Number(t.net_pnl))}</div>
                      <div className="mt-1 text-[11px] text-ink-3">{formatR(t.r_multiple == null ? null : Number(t.r_multiple))}</div>
                    </div>
                    <span aria-hidden className="text-accent">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function DailyEntryPage({ params }: { params: Promise<{ date: string }> }) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
      <Entry params={params} />
    </Suspense>
  );
}
