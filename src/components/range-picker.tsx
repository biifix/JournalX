"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Calendar } from "@/components/calendar";
import {
  PRESETS,
  formatDay,
  matchPreset,
  monthOf,
  parseDateInput,
  presetRange,
  type MonthView,
} from "@/lib/date-range";

const rowBtn =
  "w-full rounded-[5px] px-2.5 py-1.5 text-left text-[13px] hover:bg-surface-2 focus-visible:outline-accent";

/**
 * Date range menu for the dashboard: quick presets, two calendars with editable start and end fields,
 * and Apply. Applying puts the days in the URL (`?from=…&to=…`), so the server does the filtering.
 */
export function RangePicker({
  from,
  to,
  today,
}: {
  /** The range currently applied (exchange-time days). Both null means all time. */
  from: string | null;
  to: string | null;
  /** Today in exchange time, from the server, so presets agree with the dashboard's own clock. */
  today: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [fromView, setFromView] = useState<MonthView>(monthOf(today));
  const [toView, setToView] = useState<MonthView>(monthOf(today));

  const draftFrom = parseDateInput(fromText);
  const draftTo = parseDateInput(toText);
  const error = !draftFrom || !draftTo
    ? "Enter dates like Sep 1, 2026."
    : draftFrom > draftTo
      ? "The start date can't be after the end date."
      : null;

  const activePreset = matchPreset(from, to, today);
  const draftPreset = matchPreset(draftFrom, draftTo, today);
  const label = !from && !to
    ? "All time"
    : activePreset
      ? PRESETS.find((p) => p.id === activePreset)!.label
      : from && to
        ? from === to
          ? formatDay(from)
          : `${formatDay(from)} – ${formatDay(to)}`
        : from
          ? `From ${formatDay(from)}`
          : `Up to ${formatDay(to!)}`;

  function load(f: string, t: string) {
    setFromText(formatDay(f));
    setToText(formatDay(t));
    setFromView(monthOf(f));
    setToView(monthOf(t));
  }

  function toggle() {
    if (open) return setOpen(false);
    // Start from what is applied; for all time, offer the current month.
    const r = from && to ? { from, to } : presetRange("month", today);
    load(r.from, r.to);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function go(href: string) {
    start(() => {
      router.push(href);
      setOpen(false);
    });
  }

  const apply = () => {
    if (!error) go(`/?from=${draftFrom}&to=${draftTo}`);
  };

  const field =
    "w-full rounded-[6px] border bg-field px-3 py-2 text-[13px] font-medium text-ink focus-visible:outline-accent";

  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="inline-flex items-center gap-2 rounded-[7px] border border-line bg-surface px-3.5 py-2.5 text-[13px] font-medium text-ink hover:bg-surface-2"
      >
        <span className="text-ink-3">Range</span>
        {label}
        <span aria-hidden className="text-[10px] text-ink-3">
          ▾
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Date range"
          className="fixed inset-x-4 top-20 z-30 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-[10px] border border-line bg-surface shadow-xl md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:max-h-none md:w-[700px] md:overflow-hidden"
        >
          <div className="md:grid md:grid-cols-[140px_1fr]">
            <div className="bg-sidebar px-2.5 pb-3 pt-4 md:flex md:flex-col md:rounded-l-[10px] md:pb-4 md:pt-4">
              <p className="px-2 text-[10px] font-semibold tracking-[0.5px] text-ink-3">QUICK RANGES</p>
              <ul className="mt-3 flex flex-wrap gap-1 md:flex-col md:gap-0.5">
                {PRESETS.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={draftPreset === p.id}
                      onClick={() => {
                        const r = presetRange(p.id, today);
                        load(r.from, r.to);
                      }}
                      className={`${rowBtn} ${draftPreset === p.id ? "bg-accent-soft font-medium text-accent" : "text-ink"}`}
                    >
                      {p.label}
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={() => go("/")} className={`${rowBtn} ${!from && !to ? "font-medium text-accent" : "text-ink"}`}>
                    All time
                  </button>
                </li>
              </ul>
              <p className="mt-4 hidden px-2 text-[10px] text-ink-3 md:mt-auto md:block md:pt-6">Today · {formatDay(today)}</p>
            </div>

            <div className="flex flex-col">
              <div className="grid gap-4 p-4 pb-3 md:grid-cols-[1fr_1px_1fr]">
                <div>
                  <label className="flex flex-col gap-2 text-[10px] font-semibold tracking-[0.5px] text-ink-3">
                    START DATE
                    <input
                      value={fromText}
                      onChange={(e) => {
                        setFromText(e.target.value);
                        const d = parseDateInput(e.target.value);
                        if (d) setFromView(monthOf(d));
                      }}
                      aria-invalid={!draftFrom || undefined}
                      className={`${field} ${draftFrom ? "border-line" : "border-neg"}`}
                      spellCheck={false}
                    />
                  </label>
                  <div className="mt-3">
                    <Calendar
                      label="Start date"
                      view={fromView}
                      onView={setFromView}
                      from={draftFrom}
                      to={draftTo}
                      onPick={(d) => setFromText(formatDay(d))}
                    />
                  </div>
                </div>
                <div aria-hidden className="hidden bg-line md:block" />
                <div>
                  <label className="flex flex-col gap-2 text-[10px] font-semibold tracking-[0.5px] text-ink-3">
                    END DATE
                    <input
                      value={toText}
                      onChange={(e) => {
                        setToText(e.target.value);
                        const d = parseDateInput(e.target.value);
                        if (d) setToView(monthOf(d));
                      }}
                      aria-invalid={!draftTo || undefined}
                      className={`${field} ${draftTo ? "border-line" : "border-neg"}`}
                      spellCheck={false}
                    />
                  </label>
                  <div className="mt-3">
                    <Calendar
                      label="End date"
                      view={toView}
                      onView={setToView}
                      from={draftFrom}
                      to={draftTo}
                      onPick={(d) => setToText(formatDay(d))}
                    />
                  </div>
                </div>
              </div>

              <p
                className={`px-4 pb-3 text-[11px] ${error ? "text-neg" : "text-ink-3"}`}
                role={error ? "alert" : undefined}
              >
                {error ?? "Both days are included · Chicago time"}
              </p>

              <div className="mt-auto flex justify-end gap-2.5 border-t border-line px-4 py-3">
                <button
                  type="button"
                  onClick={close}
                  className="rounded-[6px] border border-line bg-surface px-6 py-2 text-[12px] font-medium text-ink hover:bg-surface-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={apply}
                  disabled={!!error || pending}
                  className="rounded-[6px] bg-accent px-5 py-2 text-[12px] font-semibold text-accent-ink hover:opacity-90 disabled:opacity-50"
                >
                  {pending ? "Applying…" : "Apply range"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
