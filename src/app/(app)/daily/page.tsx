import { Suspense } from "react";
import Link from "next/link";
import { BiasBadge } from "@/components/bias-badge";
import { DateJump } from "@/components/date-jump";
import { Card, PageHeader, buttonPrimary } from "@/components/ui";
import { OUTCOME_LABEL, asBias, asOutcome, biasAccuracy, shortDay } from "@/lib/daily";
import { formatMoney, pnlClass } from "@/lib/format";
import { dailyPnl, exchangeDay } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Daily bias · JournalX" };

const LIMIT = 90;

async function DailyList() {
  const supabase = await createClient();
  const today = exchangeDay(new Date().toISOString());
  const [{ data: notes, error }, { data: closed }] = await Promise.all([
    supabase
      .from("daily_notes")
      .select("note_date, bias, outcome, note, recap")
      .order("note_date", { ascending: false })
      .limit(LIMIT),
    supabase.from("trade_summary").select("closed_at, net_pnl").eq("is_closed", true).limit(1000),
  ]);
  if (error) return <p role="alert">Couldn&apos;t load entries: {error.message}</p>;

  const pnl = dailyPnl(
    (closed ?? []).map((t) => ({
      id: "",
      symbol: "",
      openedAt: "",
      closedAt: t.closed_at as string,
      netPnl: Number(t.net_pnl),
      rMultiple: null,
      tags: [],
    })),
  );
  const rows = (notes ?? []).map((n) => ({
    day: n.note_date as string,
    bias: asBias(n.bias),
    outcome: asOutcome(n.outcome),
    snippet: ((n.note as string) || (n.recap as string | null) || "").trim(),
  }));
  const acc = biasAccuracy(rows);

  return (
    <>
      <PageHeader
        title="Daily bias"
        subtitle="Write your read before the open, then check it after the close."
        actions={
          <>
            <DateJump max={today} />
            <Link href={`/daily/${today}`} className={buttonPrimary}>
              {rows.some((r) => r.day === today) ? "Today's entry" : "+ Today's bias"}
            </Link>
          </>
        }
      />

      <div className="flex flex-col gap-6">
        {acc.marked > 0 && (
          <Card title="Bias accuracy" subtitle={`Across ${acc.marked} day${acc.marked === 1 ? "" : "s"} you marked at end of day.`}>
            <p className="text-[28px] font-semibold leading-none tabular-nums">
              {Math.round((acc.right / acc.marked) * 100)}%
              <span className="ml-3 text-[13px] font-normal text-ink-3">
                right {acc.right} · partly {acc.partial} · wrong {acc.wrong}
              </span>
            </p>
          </Card>
        )}

        {rows.length === 0 ? (
          <Card>
            <p className="text-ink-2">
              No entries yet.{" "}
              <Link href={`/daily/${today}`} className="font-medium text-accent underline">
                Set today&apos;s bias
              </Link>
              .
            </p>
          </Card>
        ) : (
          <section className="overflow-hidden rounded-[9px] border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13px]">
                <thead>
                  <tr className="bg-surface-2 text-left text-[11px] text-ink-3">
                    <th className="px-5 py-2.5 font-medium">Date</th>
                    <th className="font-medium">Bias</th>
                    <th className="font-medium">Outcome</th>
                    <th className="font-medium">Notes</th>
                    <th className="text-right font-medium">Day P&amp;L</th>
                    <th className="px-5 text-right font-medium">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.day} className="border-t border-line">
                      <td className="px-5 py-3 font-medium">{shortDay(r.day)}</td>
                      <td>
                        <BiasBadge bias={r.bias} />
                      </td>
                      <td className="text-ink-2">{r.outcome ? OUTCOME_LABEL[r.outcome] : "—"}</td>
                      <td className="max-w-[280px] truncate pr-4 text-ink-3">{r.snippet || "—"}</td>
                      <td className={`text-right font-semibold tabular-nums ${pnlClass(pnl[r.day]?.net)}`}>
                        {pnl[r.day] ? formatMoney(pnl[r.day].net) : "—"}
                      </td>
                      <td className="px-5 text-right">
                        <Link href={`/daily/${r.day}`} className="font-medium text-accent">
                          Open →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export default function DailyPage() {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
      <DailyList />
    </Suspense>
  );
}
