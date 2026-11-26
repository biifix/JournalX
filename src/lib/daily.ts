// Daily bias journal helpers. Pure; no I/O.

export const BIASES = ["bullish", "bearish", "neutral"] as const;
export type Bias = (typeof BIASES)[number];
export const OUTCOMES = ["right", "partial", "wrong"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const OUTCOME_LABEL: Record<Outcome, string> = { right: "Bias was right", partial: "Partly right", wrong: "Bias was wrong" };

export const asBias = (v: unknown): Bias | null => (BIASES as readonly string[]).includes(v as string) ? (v as Bias) : null;
export const asOutcome = (v: unknown): Outcome | null =>
  (OUTCOMES as readonly string[]).includes(v as string) ? (v as Outcome) : null;

/** How often the bias held up, over days where an outcome was marked. */
export function biasAccuracy(days: { outcome: Outcome | null }[]): { marked: number; right: number; partial: number; wrong: number } {
  const out = { marked: 0, right: 0, partial: 0, wrong: 0 };
  for (const d of days) {
    if (!d.outcome) continue;
    out.marked += 1;
    out[d.outcome] += 1;
  }
  return out;
}

/** "Mon, Nov 23" for a YYYY-MM-DD day (no time zone shifts). */
export function shortDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}
