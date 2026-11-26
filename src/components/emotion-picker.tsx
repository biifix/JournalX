import { EMOTIONS, type EmotionId } from "@/lib/emotions";

const ON = {
  good: "has-[:checked]:bg-pos has-[:checked]:text-accent-ink",
  bad: "has-[:checked]:bg-neg has-[:checked]:text-accent-ink",
  neutral: "has-[:checked]:bg-accent has-[:checked]:text-accent-ink",
};

/** Multi-select emotion chips (checkbox group, field name `emotions`). A check mark shows on picked ones, so color isn't the only signal. */
export function EmotionPicker({ selected }: { selected: EmotionId[] }) {
  return (
    <fieldset>
      <legend className="text-[13px] font-medium text-ink-2">How did you feel?</legend>
      <p className="mb-2 text-[12px] text-ink-3">Pick everything that applies: before, during or after the trade.</p>
      <div className="flex flex-wrap gap-2">
        {EMOTIONS.map((e) => (
          <label
            key={e.id}
            className={`group flex cursor-pointer items-center gap-1.5 rounded-[5px] bg-surface-2 px-3 py-1.5 text-[13px] font-medium text-ink-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${ON[e.tone]}`}
          >
            <input type="checkbox" name="emotions" value={e.id} defaultChecked={selected.includes(e.id)} className="sr-only" />
            <span aria-hidden className="hidden group-has-[:checked]:inline">
              ✓
            </span>
            {e.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
