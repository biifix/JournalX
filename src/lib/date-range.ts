import { parseDay } from "./stats";

// Calendar-day helpers for the range picker. A "day" is a YYYY-MM-DD string in exchange time (Chicago);
// all arithmetic is done in UTC on those strings so it never depends on the machine's time zone.

export const PRESETS = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "last30", label: "Last 30 days" },
  { id: "lastMonth", label: "Last month" },
  { id: "quarter", label: "This quarter" },
  { id: "ytd", label: "YTD" },
] as const;
export type PresetId = (typeof PRESETS)[number]["id"];

export interface DayRange {
  from: string;
  to: string;
}

const toUtc = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const dayString = (d: Date) => d.toISOString().slice(0, 10);
const utcDay = (y: number, m0: number, d: number) => dayString(new Date(Date.UTC(y, m0, d)));

export function addDays(day: string, n: number): string {
  const d = toUtc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return dayString(d);
}

/** The range a quick preset stands for, given today's day. Weeks run Monday to Sunday. */
export function presetRange(id: PresetId, today: string): DayRange {
  const d = toUtc(today);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  switch (id) {
    case "today":
      return { from: today, to: today };
    case "week": {
      const from = addDays(today, -((d.getUTCDay() + 6) % 7));
      return { from, to: addDays(from, 6) };
    }
    case "month":
      return { from: utcDay(y, m, 1), to: utcDay(y, m + 1, 0) };
    case "last30":
      return { from: addDays(today, -29), to: today };
    case "lastMonth":
      return { from: utcDay(y, m - 1, 1), to: utcDay(y, m, 0) };
    case "quarter": {
      const q = Math.floor(m / 3) * 3;
      return { from: utcDay(y, q, 1), to: utcDay(y, q + 3, 0) };
    }
    case "ytd":
      return { from: utcDay(y, 0, 1), to: today };
  }
}

/** Which preset (if any) the given range equals today. */
export function matchPreset(from: string | null, to: string | null, today: string): PresetId | null {
  if (!from || !to) return null;
  return PRESETS.find((p) => {
    const r = presetRange(p.id, today);
    return r.from === from && r.to === to;
  })?.id ?? null;
}

const dayFormat = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
/** "Sep 1, 2026" */
export const formatDay = (day: string) => dayFormat.format(toUtc(day));

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Read a typed date: 2026-09-01, 9/1/2026 or Sep 1, 2026. Returns a YYYY-MM-DD day, or null. */
export function parseDateInput(text: string): string | null {
  const t = text.trim();
  const iso = parseDay(t);
  if (iso) return iso;
  const pad = (n: number | string) => String(n).padStart(2, "0");
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) return parseDay(`${m[3]}-${pad(m[1])}-${pad(m[2])}`);
  m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(t);
  if (m) {
    const month = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
    if (month >= 0) return parseDay(`${m[3]}-${pad(month + 1)}-${pad(m[2])}`);
  }
  return null;
}

export interface MonthView {
  year: number;
  month: number; // 0-11
}

export const monthOf = (day: string): MonthView => {
  const d = toUtc(day);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
};

export function shiftMonth(v: MonthView, delta: number): MonthView {
  const d = new Date(Date.UTC(v.year, v.month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

/** "September 2026" */
export const monthTitle = (v: MonthView) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(Date.UTC(v.year, v.month, 1)),
  );

/** The month's days laid out Monday-first: leading nulls pad the first week. */
export function monthCells(v: MonthView): (string | null)[] {
  const lead = (new Date(Date.UTC(v.year, v.month, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(v.year, v.month + 1, 0)).getUTCDate();
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => utcDay(v.year, v.month, i + 1)),
  ];
}

export interface TimeOfDay {
  h: number; // 0-23
  m: number; // 0-59
}

/** Read a typed time: 9:30, 09:30, 9:30 pm, 9pm or 21:05. Returns null when it isn't a real time. */
export function parseTimeInput(text: string): TimeOfDay | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(text.trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] === undefined ? 0 : Number(m[2]);
  const mer = m[3]?.toLowerCase();
  if (min > 59) return null;
  if (mer) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (mer === "p" ? 12 : 0);
  } else if (h > 23) {
    return null;
  }
  return { h, m: min };
}

/** "9:30 AM" */
export function formatTime({ h, m }: TimeOfDay): string {
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** The value a datetime-local input would hold: "2026-09-01T09:30". */
export const localDateTime = (day: string, t: TimeOfDay) =>
  `${day}T${String(t.h).padStart(2, "0")}:${String(t.m).padStart(2, "0")}`;

/** Split "2026-09-01T09:30" back into its parts, or null. */
export function splitLocalDateTime(v: string): { day: string; time: TimeOfDay } | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(v);
  const day = m && parseDay(m[1]);
  if (!m || !day || Number(m[2]) > 23 || Number(m[3]) > 59) return null;
  return { day, time: { h: Number(m[2]), m: Number(m[3]) } };
}
