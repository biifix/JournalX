const LABELS = ["", "Reckless", "Sloppy", "Okay", "Disciplined", "Textbook"];

/** 1–5 process-score buttons (radio group, field name `rating`); "None" clears it. */
export function RatingInput({ defaultValue }: { defaultValue?: number | null }) {
  return (
    <fieldset>
      <legend className="text-[13px] font-medium text-ink-2">Trade rating</legend>
      <p className="mb-2 text-[12px] text-ink-3">Process score, independent of P&amp;L.</p>
      <div className="flex flex-wrap items-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            title={LABELS[n]}
            className="flex size-9 cursor-pointer items-center justify-center rounded-[5px] bg-surface-2 text-[13px] font-medium text-ink-2 has-[:checked]:bg-accent has-[:checked]:text-accent-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
          >
            <input type="radio" name="rating" value={n} defaultChecked={defaultValue === n} className="sr-only" />
            {n}
          </label>
        ))}
        <label className="ml-1 cursor-pointer rounded-[5px] px-2 py-2 text-[12px] text-ink-3 has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
          <input type="radio" name="rating" value="" defaultChecked={defaultValue == null} className="sr-only" />
          None
        </label>
      </div>
    </fieldset>
  );
}
