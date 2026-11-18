"use client";

import { useActionState } from "react";
import { RatingInput } from "@/components/rating-input";
import { TagPicker } from "@/components/tag-picker";
import { buttonPrimary, fieldClass } from "@/components/ui";
import type { Tag } from "@/lib/types";
import { deleteTrade, updateTrade, type EditState } from "./actions";

export function EditForm({
  id,
  rating,
  notes,
  tags,
  selectedTagIds,
}: {
  id: string;
  rating: number | null;
  notes: string | null;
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
