"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { DateTimePicker } from "@/components/datetime-picker";
import { NumberStepper } from "@/components/number-stepper";
import { RatingInput } from "@/components/rating-input";
import { TagPicker } from "@/components/tag-picker";
import { Card, buttonPrimary, buttonSecondary, fieldClass } from "@/components/ui";
import { formatMoney, formatR, pnlClass } from "@/lib/format";
import { computeTrade, type TradeResult } from "@/lib/pnl";
import type { Tag } from "@/lib/types";
import { createTrade, type CreateTradeState } from "./actions";

export interface InstrumentOption {
  id: string;
  symbol: string;
  name: string;
  tick_size: number;
  tick_value: number;
}

const label = "flex flex-col gap-1.5 text-[13px] font-medium text-ink-2";
const hint = "text-[11px] font-normal text-ink-3";

// datetime-local has no timezone; convert using the browser's zone before it reaches the server.
function toIso(local: FormDataEntryValue | null): string {
  if (typeof local !== "string" || !local) return "";
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

const num = (v: FormDataEntryValue | null): number | null => {
  if (typeof v !== "string" || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Live P&L from the current form values, using the same average-price math as the database view. */
function previewOf(form: HTMLFormElement, instruments: InstrumentOption[]): TradeResult | null {
  const fd = new FormData(form);
  const inst = instruments.find((i) => i.id === fd.get("instrument_id"));
  const qty = num(fd.get("qty"));
  const entry = num(fd.get("entry_price"));
  if (!inst || !qty || qty <= 0 || entry == null) return null;
  const direction = fd.get("direction") === "short" ? "short" : "long";
  const exit = num(fd.get("exit_price"));
  const entrySide = direction === "long" ? "buy" : "sell";
  const exitSide = direction === "long" ? "sell" : "buy";
  const fills = [{ side: entrySide as "buy" | "sell", qty, price: entry, fee: num(fd.get("entry_fee")) ?? 0 }];
  if (exit != null) fills.push({ side: exitSide, qty, price: exit, fee: num(fd.get("exit_fee")) ?? 0 });
  return computeTrade({
    direction,
    tickSize: Number(inst.tick_size),
    tickValue: Number(inst.tick_value),
    plannedStop: num(fd.get("stop")),
    fills,
  });
}

function Row({ k, v, cls = "" }: { k: string; v: React.ReactNode; cls?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-[13px]">
      <dt className="text-ink-3">{k}</dt>
      <dd className={`font-medium tabular-nums ${cls}`}>{v}</dd>
    </div>
  );
}

export function TradeForm({
  instruments,
  tags,
}: {
  instruments: InstrumentOption[];
  tags: Tag[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<TradeResult | null>(null);
  const [state, action, pending] = useActionState<CreateTradeState, FormData>(
    async (prev, fd) => {
      fd.set("entry_time", toIso(fd.get("entry_time")));
      fd.set("exit_time", toIso(fd.get("exit_time")));
      const result = await createTrade(prev, fd);
      if (result.savedId) {
        formRef.current?.reset();
        setPreview(null);
      }
      return result;
    },
    {},
  );

  return (
    <form
      ref={formRef}
      action={action}
      onChange={(e) => setPreview(previewOf(e.currentTarget, instruments))}
      className="grid items-start gap-6 lg:grid-cols-[1fr_384px]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Card title="Trade Basics" subtitle="Choose the instrument and position.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Instrument *
              <select name="instrument_id" required className={fieldClass} defaultValue="">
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
            {/* A div, not a label: a label around the − / + buttons would press one when its text is clicked. */}
            <div className={label}>
              <label htmlFor="qty">Contracts *</label>
              <NumberStepper id="qty" name="qty" min={1} required />
              <span className={hint}>Whole contracts · must be greater than 0</span>
            </div>
            <fieldset className={label}>
              <legend className="mb-1.5">Direction *</legend>
              <div className="grid grid-cols-2 gap-1 rounded-[6px] border border-line bg-field p-1">
                {(["long", "short"] as const).map((d) => (
                  <label
                    key={d}
                    className={`cursor-pointer rounded-[5px] py-2 text-center text-[13px] capitalize text-ink-2 hover:bg-surface-2 has-[:checked]:font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                      d === "long"
                        ? "has-[:checked]:bg-pos-soft has-[:checked]:text-pos"
                        : "has-[:checked]:bg-neg-soft has-[:checked]:text-neg"
                    }`}
                  >
                    <input type="radio" name="direction" value={d} defaultChecked={d === "long"} className="sr-only" />
                    {d}
                  </label>
                ))}
              </div>
              <span className={hint}>Long buys first; short sells first.</span>
            </fieldset>
          </div>
        </Card>

        <Card title="Entry and Exit" subtitle="Leave the exit blank for a trade that is still open.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Entry price *
              <input name="entry_price" type="number" step="any" required className={fieldClass} />
            </label>
            <label className={label}>
              Exit price
              <input name="exit_price" type="number" step="any" className={fieldClass} />
            </label>
            <div className={label}>
              <span id="entry-time-label">Entry time *</span>
              <DateTimePicker name="entry_time" labelId="entry-time-label" required />
              <span className={hint}>Entered in your local time; shown in Chicago time (CT).</span>
            </div>
            <div className={label}>
              <span id="exit-time-label">Exit time</span>
              <DateTimePicker name="exit_time" labelId="exit-time-label" />
              <span className={hint}>Required when an exit price is set.</span>
            </div>
          </div>
        </Card>

        <Card title="Fees and Risk" subtitle="Record costs and the risk you planned before entering.">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className={label}>
              Entry fees
              <input name="entry_fee" type="number" step="any" min={0} className={fieldClass} />
              <span className={hint}>Total, defaults to $0</span>
            </label>
            <label className={label}>
              Exit fees
              <input name="exit_fee" type="number" step="any" min={0} className={fieldClass} />
              <span className={hint}>Total, defaults to $0</span>
            </label>
            <label className={label}>
              Planned stop
              <input name="stop" type="number" step="any" className={fieldClass} />
              <span className={hint}>Price level; enables R-multiple</span>
            </label>
          </div>
        </Card>

        <Card title="Journal Notes" subtitle="Capture your thinking now. You can complete the review later.">
          <div className="flex flex-col gap-5">
            <TagPicker tags={tags} />
            <RatingInput />
            <label className={label}>
              Trade notes
              <textarea name="notes" rows={4} className={`${fieldClass} font-normal`} />
              <span className={hint}>Add context, your entry reasoning, or one lesson to revisit.</span>
            </label>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <div className="text-[12px] text-ink-3">
            You can edit the trade and review later.
            {state.error && (
              <p role="alert" className="mt-1 text-[13px] text-neg">
                {state.error}
              </p>
            )}
            {state.savedId && (
              <p role="status" className="mt-1 text-[13px] text-pos">
                ✓ Trade saved.{" "}
                <Link href={`/trades/${state.savedId}`} className="underline">
                  View it
                </Link>
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <Link href="/trades" className={buttonSecondary}>
              Cancel
            </Link>
            <button disabled={pending} className={buttonPrimary}>
              {pending ? "Saving…" : "✓ Save Trade"}
            </button>
          </div>
        </div>
      </div>

      <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
        <Card
          title="Trade preview"
          action={<span className="rounded-[4px] bg-surface-2 px-2 py-1 text-[11px] text-ink-3">Read-only</span>}
        >
          <div className="text-[12px] text-ink-3">Net P&amp;L · USD</div>
          <div
            className={`mt-1 text-[32px] font-semibold leading-tight tabular-nums ${pnlClass(preview?.netPnl)}`}
            aria-live="polite"
          >
            {preview?.netPnl != null ? formatMoney(preview.netPnl) : "—"}
          </div>
          {!preview?.isClosed && preview && <p className="mt-1 text-[11px] text-ink-3">Open trade, so there is no P&amp;L yet.</p>}
          <dl className="mt-4 divide-y divide-line border-t border-line pt-2">
            <Row k="Gross P&L" v={formatMoney(preview?.grossPnl)} />
            <Row k="Total fees" v={preview ? formatMoney(-preview.fees) : "—"} />
            <Row k="Planned risk" v={preview?.riskAmount != null ? `$${preview.riskAmount.toFixed(2)}` : "—"} />
            <Row k="R-multiple" v={formatR(preview?.rMultiple)} cls={pnlClass(preview?.rMultiple)} />
          </dl>
          <p className="mt-3 text-[11px] text-ink-3">Calculated automatically · not editable</p>
        </Card>

        <Card title="Before you save">
          <ul className="flex flex-col gap-1 text-[13px] text-ink-2">
            <li>Prices and contracts must be greater than 0.</li>
            <li>Exit time must be after entry time.</li>
            <li>Fees cannot be negative.</li>
          </ul>
          <p className="mt-3 text-[11px] text-ink-3">Your trade is only saved when you select Save Trade.</p>
        </Card>
      </aside>
    </form>
  );
}
