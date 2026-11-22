"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Calendar } from "@/components/calendar";
import {
  formatDay,
  formatTime,
  localDateTime,
  monthOf,
  parseDateInput,
  parseTimeInput,
  splitLocalDateTime,
  type MonthView,
} from "@/lib/date-range";

const pad = (n: number) => String(n).padStart(2, "0");
const nowLocal = () => {
  const d = new Date();
  return {
    day: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: { h: d.getHours(), m: d.getMinutes() },
  };
};

/**
 * Date and time field with the same calendar menu as the dashboard's range picker. It submits the same value a
 * `datetime-local` input would ("2026-09-01T09:30", the browser's local time), so the form code is unchanged.
 */
export function DateTimePicker({ name, required, labelId }: { name: string; required?: boolean; labelId?: string }) {
  const [value, setValue] = useState(""); // applied value
  const [open, setOpen] = useState(false);
  const [dateText, setDateText] = useState("");
  const [timeText, setTimeText] = useState("");
  const [view, setView] = useState<MonthView>({ year: 2026, month: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const panelId = useId();

  const applied = splitLocalDateTime(value);
  const day = parseDateInput(dateText);
  const time = parseTimeInput(timeText);
  const error = !day ? "Enter a date like Sep 1, 2026." : !time ? "Enter a time like 9:30 AM." : null;

  // The form's Reset (used after saving a trade) clears this field too.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onReset = () => setValue("");
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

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

  function toggle() {
    if (open) return setOpen(false);
    const start = applied ?? nowLocal(); // computed on click, never during render, so server and client agree
    setDateText(formatDay(start.day));
    setTimeText(formatTime(start.time));
    setView(monthOf(start.day));
    setOpen(true);
  }

  function apply() {
    if (!day || !time) return;
    setValue(localDateTime(day, time));
    setOpen(false);
    trigger.current?.focus();
  }

  const field =
    "w-full rounded-[6px] border bg-field px-3 py-2 text-[13px] font-medium text-ink focus-visible:outline-accent";

  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={toggle}
        aria-labelledby={labelId}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="flex h-[42px] w-full items-center justify-between gap-2 rounded-[6px] border border-line bg-field px-3 text-left text-[14px] font-medium text-ink hover:bg-surface-2"
      >
        <span className={applied ? "" : "font-normal text-ink-3"}>
          {applied ? `${formatDay(applied.day)} · ${formatTime(applied.time)}` : "Select date and time"}
        </span>
        <span aria-hidden className="text-[10px] text-ink-3">
          ▾
        </span>
      </button>
      {/* Carries the value for the form. Kept focusable-free but not read-only, so `required` still blocks an empty submit. */}
      <input
        ref={hidden}
        name={name}
        value={value}
        required={required}
        onChange={() => {}}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
      />

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Choose date and time"
          className="fixed inset-x-4 top-24 z-30 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-[10px] border border-line bg-surface shadow-xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:max-h-none sm:w-[300px] sm:overflow-visible"
        >
          <div className="p-4 pb-3">
            <div className="grid grid-cols-[1fr_104px] gap-3">
              <label className="flex flex-col gap-2 text-[10px] font-semibold tracking-[0.5px] text-ink-3">
                DATE
                <input
                  value={dateText}
                  onChange={(e) => {
                    setDateText(e.target.value);
                    const d = parseDateInput(e.target.value);
                    if (d) setView(monthOf(d));
                  }}
                  aria-invalid={!day || undefined}
                  className={`${field} ${day ? "border-line" : "border-neg"}`}
                  spellCheck={false}
                />
              </label>
              <label className="flex flex-col gap-2 text-[10px] font-semibold tracking-[0.5px] text-ink-3">
                TIME
                <input
                  value={timeText}
                  onChange={(e) => setTimeText(e.target.value)}
                  aria-invalid={!time || undefined}
                  className={`${field} ${time ? "border-line" : "border-neg"}`}
                  spellCheck={false}
                />
              </label>
            </div>
            <div className="mt-3">
              <Calendar
                label="Date"
                view={view}
                onView={setView}
                from={day}
                to={day}
                onPick={(d) => setDateText(formatDay(d))}
              />
            </div>
          </div>

          <p className={`px-4 pb-3 text-[11px] ${error ? "text-neg" : "text-ink-3"}`} role={error ? "alert" : undefined}>
            {error ?? "Your local time. Shown as Chicago time (CT) in the journal."}
          </p>

          <div className="flex justify-end gap-2.5 border-t border-line px-4 py-3">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
              className="rounded-[6px] border border-line bg-surface px-6 py-2 text-[12px] font-medium text-ink hover:bg-surface-2"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={!!error}
              className="rounded-[6px] bg-accent px-5 py-2 text-[12px] font-semibold text-accent-ink hover:opacity-90 disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
