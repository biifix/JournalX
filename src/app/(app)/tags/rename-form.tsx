"use client";

import { useActionState } from "react";
import { fieldClass } from "@/components/ui";
import { MAX_TAG_LENGTH } from "@/lib/tag-input";
import { renameTag, type RenameState } from "./actions";

/** Inline rename for one tag. Renaming keeps every trade's link to the tag; only the name changes. */
export function RenameForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState<RenameState, FormData>(renameTag.bind(null, id), {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`tag-${id}`}>
        Tag name
      </label>
      <input
        id={`tag-${id}`}
        name="name"
        defaultValue={name}
        key={state.saved ?? name}
        maxLength={MAX_TAG_LENGTH}
        required
        className={`${fieldClass} !w-[220px] !py-1.5 !text-[13px]`}
      />
      <button
        disabled={pending}
        className="rounded-[6px] border border-line px-3 py-1.5 text-[12px] font-medium text-ink-2 hover:bg-surface-2 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Rename"}
      </button>
      {state.error && (
        <span role="alert" className="text-[12px] text-neg">
          {state.error}
        </span>
      )}
      {state.saved && !state.error && (
        <span role="status" className="text-[12px] text-pos">
          ✓ Saved
        </span>
      )}
    </form>
  );
}
