// Dashboard statistics over closed trades. Pure functions; no I/O.

export const EXCHANGE_TZ = "America/Chicago";

export interface ClosedTrade {
  id: string;
  symbol: string;
  openedAt: string;
  closedAt: string;
  netPnl: number;
  rMultiple: number | null;
  tags: { kind: "setup" | "mistake"; name: string }[];
}

export interface Stats {
  count: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number | null;
  netPnl: number;
  grossProfit: number;
  grossLoss: number; // <= 0
  profitFactor: number | null; // null when there are no losing trades
  avgWin: number | null;
  avgLoss: number | null; // negative
  avgR: number | null;
  expectancy: number | null; // average net P&L per trade
  largestWin: number | null;
  largestLoss: number | null;
}

export function computeStats(trades: ClosedTrade[]): Stats {
  const wins = trades.filter((t) => t.netPnl > 0);
  const losses = trades.filter((t) => t.netPnl < 0);
  const grossProfit = wins.reduce((s, t) => s + t.netPnl, 0);
  const grossLoss = losses.reduce((s, t) => s + t.netPnl, 0);
  const netPnl = grossProfit + grossLoss;
  const withR = trades.filter((t) => t.rMultiple != null);
  const count = trades.length;

  return {
    count,
    wins: wins.length,
    losses: losses.length,
    breakeven: count - wins.length - losses.length,
    winRate: count ? wins.length / count : null,
    netPnl,
    grossProfit,
    grossLoss,
    profitFactor: grossLoss < 0 ? grossProfit / -grossLoss : null,
    avgWin: wins.length ? grossProfit / wins.length : null,
    avgLoss: losses.length ? grossLoss / losses.length : null,
    avgR: withR.length ? withR.reduce((s, t) => s + t.rMultiple!, 0) / withR.length : null,
    expectancy: count ? netPnl / count : null,
    largestWin: wins.length ? Math.max(...wins.map((t) => t.netPnl)) : null,
    largestLoss: losses.length ? Math.min(...losses.map((t) => t.netPnl)) : null,
  };
}

export interface EquityPoint {
  n: number; // 0 = start
  closedAt: string | null;
  symbol: string | null;
  pnl: number;
  cumulative: number;
  r: number; // this trade's R (0 when it had no stop)
  cumulativeR: number;
}

/** Cumulative net P&L (and R) in close order, starting from a zero point. */
export function equityCurve(trades: ClosedTrade[]): EquityPoint[] {
  const sorted = [...trades].sort(
    (a, b) => a.closedAt.localeCompare(b.closedAt) || a.id.localeCompare(b.id),
  );
  const points: EquityPoint[] = [
    { n: 0, closedAt: null, symbol: null, pnl: 0, cumulative: 0, r: 0, cumulativeR: 0 },
  ];
  let cum = 0;
  let cumR = 0;
  sorted.forEach((t, i) => {
    cum += t.netPnl;
    const r = t.rMultiple ?? 0;
    cumR += r;
    points.push({
      n: i + 1,
      closedAt: t.closedAt,
      symbol: t.symbol,
      pnl: t.netPnl,
      cumulative: cum,
      r,
      cumulativeR: cumR,
    });
  });
  return points;
}

/** Exchange-time calendar day ("YYYY-MM-DD") of an instant. */
export function exchangeDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: EXCHANGE_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export interface DayPnl {
  net: number;
  count: number;
  /** Trades with a net gain, so the day's win rate is wins / count. */
  wins: number;
}

/** Net P&L per exchange-time day, by the day each trade closed. */
export function dailyPnl(trades: ClosedTrade[]): Record<string, DayPnl> {
  const out: Record<string, DayPnl> = {};
  for (const t of trades) {
    const day = exchangeDay(t.closedAt);
    const d = (out[day] ??= { net: 0, count: 0, wins: 0 });
    d.net += t.netPnl;
    d.count += 1;
    if (t.netPnl > 0) d.wins += 1;
  }
  return out;
}

/** Trades per exchange-time day (by close), oldest first within each day. Powers the calendar's day popup. */
export function groupByDay<T extends { closedAt: string }>(trades: T[]): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const t of trades) (out[exchangeDay(t.closedAt)] ??= []).push(t);
  for (const list of Object.values(out)) list.sort((a, b) => Date.parse(a.closedAt) - Date.parse(b.closedAt));
  return out;
}

export interface Group {
  key: string;
  stats: Stats;
}

/** Group trades by one or more keys each (a trade with two tags counts in both groups). */
export function groupStats(trades: ClosedTrade[], keysOf: (t: ClosedTrade) => string[]): Group[] {
  const map = new Map<string, ClosedTrade[]>();
  for (const t of trades) {
    for (const key of new Set(keysOf(t))) {
      const list = map.get(key);
      if (list) list.push(t);
      else map.set(key, [t]);
    }
  }
  return [...map].map(([key, list]) => ({ key, stats: computeStats(list) }));
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** Weekday of an instant in exchange time. */
export function exchangeWeekday(iso: string): (typeof WEEKDAYS)[number] {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: EXCHANGE_TZ, weekday: "short" }).format(
    new Date(iso),
  );
  return name as (typeof WEEKDAYS)[number];
}

// ---------------------------------------------------------------------------
// Date ranges (trading days in exchange time)
// ---------------------------------------------------------------------------

function tzOffsetMs(at: Date, tz: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(at)
      .map((x) => [x.type, Number(x.value)]),
  );
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** The instant at which the given exchange-time calendar day starts. */
function exchangeMidnight(year: number, month: number, day: number): Date {
  const guess = Date.UTC(year, month - 1, day);
  const first = guess - tzOffsetMs(new Date(guess), EXCHANGE_TZ);
  return new Date(guess - tzOffsetMs(new Date(first), EXCHANGE_TZ));
}

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

/** A real calendar day written YYYY-MM-DD, or null. */
export function parseDay(v: Param): string | null {
  const s = first(v)?.trim() ?? "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? s : null;
}

/** The dashboard's date window. `start` is inclusive and `end` exclusive; null means unbounded on that side. */
export interface RangeWindow {
  start: Date | null;
  end: Date | null;
  /** The chosen days (exchange time, both inclusive), or null when that side is open. No range at all means all time. */
  from: string | null;
  to: string | null;
}

/**
 * Resolve the URL params `from` and `to` (YYYY-MM-DD, exchange time, both days inclusive) into a window.
 * Either may be left out. Invalid dates are ignored, and a reversed pair is swapped.
 */
export function resolveRange(params: { from?: Param; to?: Param }): RangeWindow {
  let from = parseDay(params.from);
  let to = parseDay(params.to);
  if (from && to && from > to) [from, to] = [to, from];
  const at = (day: string, plus: number) => {
    const [y, m, d] = day.split("-").map(Number);
    return exchangeMidnight(y, m, d + plus);
  };
  return { start: from ? at(from, 0) : null, end: to ? at(to, 1) : null, from, to };
}

// ---------------------------------------------------------------------------
// Axis helpers
// ---------------------------------------------------------------------------

/** Round tick values covering [min, max], always including 0. */
export function niceTicks(min: number, max: number, target = 5): number[] {
  const lo = Math.min(min, 0);
  const hi = Math.max(max, 0);
  if (lo === hi) return [0, 1];
  const span = hi - lo;
  const rough = span / target;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? 10 * pow;
  const ticks: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step / 2; v += step) {
    ticks.push(Math.round(v * 1e6) / 1e6);
  }
  return ticks;
}
