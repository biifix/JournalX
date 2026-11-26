import type { Bias } from "@/lib/daily";

const STYLE: Record<Bias, string> = {
  bullish: "bg-pos-soft text-pos",
  bearish: "bg-neg-soft text-neg",
  neutral: "bg-surface-2 text-ink-2",
};
const ARROW: Record<Bias, string> = { bullish: "▲", bearish: "▼", neutral: "◆" };

/** A day's bias as a colored pill. The arrow and the word carry it too, so color is never the only signal. */
export function BiasBadge({ bias }: { bias: Bias | null }) {
  if (!bias) return <span className="text-ink-3">—</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[11px] font-medium capitalize ${STYLE[bias]}`}>
      <span aria-hidden>{ARROW[bias]}</span>
      {bias}
    </span>
  );
}
