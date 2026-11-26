import Link from "next/link";
import { BiasBadge } from "@/components/bias-badge";
import { Card, buttonPrimary } from "@/components/ui";
import { OUTCOME_LABEL, asBias, asOutcome, biasAccuracy, shortDay } from "@/lib/daily";
import { exchangeDay } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

/** Dashboard card: today's bias (exchange-time day), or a prompt to set it, plus how often recent bias held up. */
export async function TodayBias() {
  const supabase = await createClient(); // dynamic, so the clock below is safe to read
  const today = exchangeDay(new Date().toISOString());
  const { data } = await supabase
    .from("daily_notes")
    .select("note_date, bias, outcome, note, key_levels")
    .order("note_date", { ascending: false })
    .limit(60);

  const mine = (data ?? []).find((n) => n.note_date === today);
  const bias = asBias(mine?.bias);
  const outcome = asOutcome(mine?.outcome);
  const acc = biasAccuracy((data ?? []).map((n) => ({ outcome: asOutcome(n.outcome) })));
  const why = ((mine?.note as string | undefined) ?? "").trim();

  return (
    <Card
      title="Today's bias"
      subtitle={shortDay(today)}
      action={
        <Link href="/daily" className="text-[12px] font-medium text-accent">
          All entries →
        </Link>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        {bias ? (
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <BiasBadge bias={bias} />
              {outcome && <span className="text-[12px] text-ink-2">{OUTCOME_LABEL[outcome]}</span>}
            </div>
            {why && <p className="line-clamp-2 text-[13px] text-ink-2">{why}</p>}
          </div>
        ) : (
          <p className="min-w-0 flex-1 text-[13px] text-ink-3">You haven&apos;t set a bias for today yet.</p>
        )}
        <div className="flex items-center gap-6">
          {acc.marked > 0 && (
            <div className="text-right">
              <div className="text-[11px] text-ink-3">Bias accuracy</div>
              <div className="text-[18px] font-semibold tabular-nums">
                {Math.round((acc.right / acc.marked) * 100)}%
                <span className="ml-1.5 text-[11px] font-normal text-ink-3">of {acc.marked}</span>
              </div>
            </div>
          )}
          <Link href={`/daily/${today}`} className={buttonPrimary}>
            {bias ? "Edit today" : "Set today's bias"}
          </Link>
        </div>
      </div>
    </Card>
  );
}
