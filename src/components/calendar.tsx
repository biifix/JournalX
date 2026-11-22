"use client";

import { formatDay, monthCells, monthTitle, shiftMonth, type MonthView } from "@/lib/date-range";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * Month calendar (Monday first) shared by the dashboard range menu and the trade form's date-time picker.
 * `from` and `to` highlight the chosen day, or a range with the days between tinted; pass the same day for both
 * (or only `from`) to mark a single date.
 */
export function Calendar({
  label,
  view,
  onView,
  from,
  to,
  onPick,
}: {
  label: string;
  view: MonthView;
  onView: (v: MonthView) => void;
  from: string | null;
  to: string | null;
  onPick: (day: string) => void;
}) {
  const nav = "h-[28px] w-8 rounded-[4px] text-[20px] leading-none text-ink-3 hover:bg-surface-2 hover:text-ink";
  return (
    <div role="group" aria-label={`${label} calendar`}>
      <div className="grid grid-cols-[32px_1fr_32px] items-center">
        <button type="button" aria-label="Previous month" onClick={() => onView(shiftMonth(view, -1))} className={nav}>
          ‹
        </button>
        <p className="text-center text-[13px] font-semibold" aria-live="polite">
          {monthTitle(view)}
        </p>
        <button type="button" aria-label="Next month" onClick={() => onView(shiftMonth(view, 1))} className={nav}>
          ›
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-y-[2px] text-center">
        {WEEKDAYS.map((d, i) => (
          <span key={i} aria-hidden className="pb-1 text-[11px] text-ink-3">
            {d}
          </span>
        ))}
        {monthCells(view).map((day, i) => {
          if (!day) return <span key={`pad-${i}`} />;
          const isEdge = day === from || day === to;
          const inside = from && to && day > from && day < to;
          return (
            <button
              key={day}
              type="button"
              aria-label={`Choose ${formatDay(day)}`}
              aria-pressed={isEdge}
              onClick={() => onPick(day)}
              className={`mx-auto h-[28px] w-[34px] rounded-[5px] text-[12px] tabular-nums ${
                isEdge
                  ? "bg-accent font-semibold text-accent-ink"
                  : inside
                    ? "bg-accent-soft text-accent"
                    : "text-ink hover:bg-surface-2"
              }`}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
