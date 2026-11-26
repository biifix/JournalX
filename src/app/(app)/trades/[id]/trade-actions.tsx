"use client";

import { useActionState } from "react";
import { EmotionPicker } from "@/components/emotion-picker";
import { RatingInput } from "@/components/rating-input";
import { TagPicker } from "@/components/tag-picker";
import { TradeImageUploader, type TradeImage } from "@/components/trade-image-uploader";
import { buttonPrimary, fieldClass } from "@/components/ui";
import type { EmotionId } from "@/lib/emotions";
import type { Tag } from "@/lib/types";
import { deleteTrade, updateTrade, type EditState } from "./actions";

export function EditForm({
  id,
  rating,
  notes,
  pros,
  cons,
  emotions,
  emotionNotes,
  userId,
  images,
  tags,
  selectedTagIds,
}: {
  id: string;
  rating: number | null;
  notes: string | null;
  pros: string | null;
  cons: string | null;
  emotions: EmotionId[];
  emotionNotes: string | null;
  userId: string;
  images: { pro: TradeImage[]; con: TradeImage[]; chart: TradeImage[] };
  tags: Tag[];
  selectedTagIds: string[];
}) {
  const [state, action, pending] = useActionState<EditState, FormData>(
    updateTrade.bind(null, id),
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-5">
      <RatingInput defaultValue={rating} />
      <TagPicker tags={tags} selectedIds={selectedTagIds} />
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
        Notes
        <textarea name="notes" rows={5} defaultValue={notes ?? ""} className={`${fieldClass} font-normal`} />
      </label>
      <section aria-label="Emotions" className="flex flex-col gap-3">
        <EmotionPicker selected={emotions} />
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
          Emotion notes
          <textarea
            name="emotion_notes"
            rows={3}
            maxLength={10000}
            defaultValue={emotionNotes ?? ""}
            placeholder="What triggered it? Did it change what you did?"
            className={`${fieldClass} font-normal`}
          />
        </label>
      </section>
      <div className="grid gap-5 md:grid-cols-2">
        <section aria-label="Pros" className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-pos">
            Pros — what went well
            <textarea
              name="pros"
              rows={5}
              maxLength={10000}
              defaultValue={pros ?? ""}
              placeholder="Followed the plan, waited for confirmation…"
              className={`${fieldClass} font-normal text-ink`}
            />
          </label>
          <TradeImageUploader table="trade_images" folder={`${userId}/${id}`} owner={{ trade_id: id }} kind="pro" label="Pros" initial={images.pro} />
        </section>
        <section aria-label="Cons" className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-neg">
            Cons — what to improve
            <textarea
              name="cons"
              rows={5}
              maxLength={10000}
              defaultValue={cons ?? ""}
              placeholder="Entered early, moved my stop…"
              className={`${fieldClass} font-normal text-ink`}
            />
          </label>
          <TradeImageUploader table="trade_images" folder={`${userId}/${id}`} owner={{ trade_id: id }} kind="con" label="Cons" initial={images.con} />
        </section>
      </div>
      <section aria-label="Chart" className="flex flex-col gap-2">
        <h3 className="text-[13px] font-medium text-ink-2">Chart</h3>
        <TradeImageUploader table="trade_images" folder={`${userId}/${id}`} owner={{ trade_id: id }} kind="chart" label="Chart" initial={images.chart} />
      </section>
      <p className="-mt-2 text-[11px] text-ink-3">Images save as soon as they upload. Text saves with Save review.</p>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={buttonPrimary}>
          {pending ? "Saving…" : "Save review"}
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
    </form>
  );
}

export function DeleteButton({ id }: { id: string }) {
  return (
    <form
      action={deleteTrade.bind(null, id)}
      onSubmit={(e) => {
        if (!window.confirm("Delete this trade and all its fills? This can't be undone."))
          e.preventDefault();
      }}
    >
      <button className="rounded-[7px] border border-neg px-4 py-2.5 text-[13px] font-medium text-neg hover:bg-neg-soft">
        Delete trade
      </button>
    </form>
  );
}
