"use client";

import { useActionState } from "react";
import { TagPicker } from "@/components/tag-picker";
import type { Tag } from "@/lib/types";
import { deleteTrade, updateTrade, type EditState } from "./actions";

const input = "w-full rounded border border-neutral-400 bg-transparent px-3 py-2";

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
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Rating (1–5)
        <input
          name="rating"
          type="number"
          min={1}
          max={5}
          step={1}
          defaultValue={rating ?? ""}
          className={`${input} max-w-24`}
        />
      </label>
      <TagPicker tags={tags} selectedIds={selectedTagIds} />
      <label className="flex flex-col gap-1 text-sm">
        Notes
        <textarea name="notes" rows={4} defaultValue={notes ?? ""} className={input} />
      </label>
      <div className="flex items-center gap-4">
        <button
          disabled={pending}
          className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        {state.saved && <p className="text-sm text-green-600">Saved.</p>}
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
      <button className="rounded border border-red-600 px-3 py-1.5 text-sm text-red-600">
        Delete trade
      </button>
    </form>
  );
}
