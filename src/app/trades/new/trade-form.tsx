"use client";

import { useActionState, useRef } from "react";
import { TagPicker } from "@/components/tag-picker";
import type { Tag } from "@/lib/types";
import { createTrade, type CreateTradeState } from "./actions";

export interface InstrumentOption {
  id: string;
  symbol: string;
  name: string;
}

const input =
  "w-full rounded border border-neutral-400 bg-transparent px-3 py-2";
const label = "flex flex-col gap-1 text-sm";

// datetime-local has no timezone; convert using the browser's zone before it reaches the server.
function toIso(local: FormDataEntryValue | null): string {
  if (typeof local !== "string" || !local) return "";
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

export function TradeForm({
  instruments,
  tags,
}: {
  instruments: InstrumentOption[];
  tags: Tag[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<CreateTradeState, FormData>(
    async (prev, fd) => {
      fd.set("entry_time", toIso(fd.get("entry_time")));
      fd.set("exit_time", toIso(fd.get("exit_time")));
      const result = await createTrade(prev, fd);
      if (result.savedId) formRef.current?.reset();
      return result;
    },
    {},
  );

  return (
    <form ref={formRef} action={action} className="grid grid-cols-2 gap-4">
      <label className={label}>
        Instrument
        <select name="instrument_id" required className={input} defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {instruments.map((i) => (
            <option key={i.id} value={i.id}>
              {i.symbol} — {i.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Direction
        <select name="direction" required className={input} defaultValue="long">
          <option value="long">Long</option>
          <option value="short">Short</option>
        </select>
      </label>

      <label className={label}>
        Contracts
        <input name="qty" type="number" min={1} step={1} required className={input} />
      </label>
      <label className={label}>
        Planned stop (optional)
        <input name="stop" type="number" step="any" className={input} />
      </label>

      <label className={label}>
        Entry price
        <input name="entry_price" type="number" step="any" required className={input} />
      </label>
      <label className={label}>
        Entry time
        <input name="entry_time" type="datetime-local" required className={input} />
      </label>
      <label className={label}>
        Entry fees (total)
        <input name="entry_fee" type="number" step="any" min={0} className={input} />
      </label>
      <span />

      <label className={label}>
        Exit price (blank = still open)
        <input name="exit_price" type="number" step="any" className={input} />
      </label>
      <label className={label}>
        Exit time
        <input name="exit_time" type="datetime-local" className={input} />
      </label>
      <label className={label}>
        Exit fees (total)
        <input name="exit_fee" type="number" step="any" min={0} className={input} />
      </label>
      <label className={label}>
        Rating (1–5)
        <input name="rating" type="number" min={1} max={5} step={1} className={input} />
      </label>

      <div className="col-span-2">
        <TagPicker tags={tags} />
      </div>

      <label className={`${label} col-span-2`}>
        Notes
        <textarea name="notes" rows={3} className={input} />
      </label>

      <div className="col-span-2 flex items-center gap-4">
        <button
          disabled={pending}
          className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {pending ? "Saving…" : "Save trade"}
        </button>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        {state.savedId && <p className="text-sm text-green-600">Trade saved.</p>}
      </div>
    </form>
  );
}
