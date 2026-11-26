"use client";

import { useActionState } from "react";
import { TradeImageUploader, type TradeImage } from "@/components/trade-image-uploader";
import { buttonPrimary, fieldClass } from "@/components/ui";
import { BIASES, OUTCOMES, OUTCOME_LABEL, type Bias, type Outcome } from "@/lib/daily";
import { saveDaily, type DailyState } from "./actions";

const chip =
  "flex cursor-pointer items-center justify-center rounded-[6px] bg-surface-2 px-4 py-2 text-[13px] font-medium capitalize text-ink-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

function Choice({ name, value, label, checked, on }: { name: string; value: string; label: string; checked: boolean; on: string }) {
  return (
    <label className={`${chip} ${on}`}>
      <input type="radio" name={name} value={value} defaultChecked={checked} className="sr-only" />
      {label}
    </label>
  );
}

const BIAS_ON: Record<Bias, string> = {
  bullish: "has-[:checked]:bg-pos has-[:checked]:text-accent-ink",
  bearish: "has-[:checked]:bg-neg has-[:checked]:text-accent-ink",
  neutral: "has-[:checked]:bg-accent has-[:checked]:text-accent-ink",
};
const OUTCOME_ON: Record<Outcome, string> = {
  right: "has-[:checked]:bg-pos has-[:checked]:text-accent-ink",
  partial: "has-[:checked]:bg-accent has-[:checked]:text-accent-ink",
  wrong: "has-[:checked]:bg-neg has-[:checked]:text-accent-ink",
};

export function DailyForm({
  date,
  userId,
  entry,
  images,
}: {
  date: string;
  userId: string;
  entry: { bias: Bias | null; note: string; key_levels: string | null; outcome: Outcome | null; recap: string | null };
  images: { bias: TradeImage[]; recap: TradeImage[] };
}) {
  const [state, action, pending] = useActionState<DailyState, FormData>(saveDaily.bind(null, date), {});
  const folder = `${userId}/daily/${date}`;
  const owner = { note_date: date };
  return (
    <form action={action} className="flex flex-col gap-8">
      <section aria-label="Morning bias" className="flex flex-col gap-5">
        <div>
          <h2 className="text-[16px] font-semibold">Morning bias</h2>
          <p className="mt-1 text-[12px] text-ink-3">Your read before the open. Write it down before you trade.</p>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-ink-2">Bias</legend>
          <div className="flex flex-wrap items-center gap-2">
            {BIASES.map((b) => (
              <Choice key={b} name="bias" value={b} label={b} checked={entry.bias === b} on={BIAS_ON[b]} />
            ))}
            <label className="ml-1 cursor-pointer rounded-[5px] px-2 py-2 text-[12px] text-ink-3 has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
              <input type="radio" name="bias" value="" defaultChecked={entry.bias == null} className="sr-only" />
              None
            </label>
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
          Why this bias?
          <textarea
            name="note"
            rows={5}
            maxLength={10000}
            defaultValue={entry.note}
            placeholder="Higher-timeframe structure, overnight action, news, what would change your mind…"
            className={`${fieldClass} font-normal`}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
          Key levels
          <textarea
            name="key_levels"
            rows={3}
            maxLength={10000}
            defaultValue={entry.key_levels ?? ""}
            placeholder="Prior day high/low, gap, 2hr range, targets…"
            className={`${fieldClass} font-normal`}
          />
        </label>
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-medium text-ink-2">Bias charts</h3>
          <TradeImageUploader table="daily_images" folder={folder} owner={owner} kind="bias" label="Bias chart" initial={images.bias} />
        </div>
      </section>

      <section aria-label="End of day" className="flex flex-col gap-5 border-t border-line pt-6">
        <div>
          <h2 className="text-[16px] font-semibold">End of day</h2>
          <p className="mt-1 text-[12px] text-ink-3">How did it play out? Marking this builds your bias accuracy on the dashboard.</p>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-ink-2">Outcome</legend>
          <div className="flex flex-wrap items-center gap-2">
            {OUTCOMES.map((o) => (
              <Choice key={o} name="outcome" value={o} label={OUTCOME_LABEL[o]} checked={entry.outcome === o} on={OUTCOME_ON[o]} />
            ))}
            <label className="ml-1 cursor-pointer rounded-[5px] px-2 py-2 text-[12px] text-ink-3 has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
              <input type="radio" name="outcome" value="" defaultChecked={entry.outcome == null} className="sr-only" />
              Not yet
            </label>
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
          Recap
          <textarea
            name="recap"
            rows={4}
            maxLength={10000}
            defaultValue={entry.recap ?? ""}
            placeholder="What the market actually did, what you missed, what you'd do again…"
            className={`${fieldClass} font-normal`}
          />
        </label>
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-medium text-ink-2">Recap charts</h3>
          <TradeImageUploader table="daily_images" folder={folder} owner={owner} kind="recap" label="Recap chart" initial={images.recap} />
        </div>
      </section>

      <div className="flex flex-col gap-2">
        <p className="text-[11px] text-ink-3">Images save as soon as they upload. Text saves with Save entry.</p>
        <div className="flex items-center gap-4">
          <button disabled={pending} className={buttonPrimary}>
            {pending ? "Saving…" : "Save entry"}
          </button>
          {state.error && (
            <p role="alert" className="text-sm text-neg">
              {state.error}
            </p>
          )}
          {state.saved && (
            <p role="status" className="text-sm text-pos">
              ✓ Saved
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
