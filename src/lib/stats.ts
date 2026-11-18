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
}

/** Net P&L per exchange-time day, by the day each trade closed. */
export function dailyPnl(trades: ClosedTrade[]): Record<string, DayPnl> {
  const out: Record<string, DayPnl> = {};
  for (const t of trades) {
    const day = exchangeDay(t.closedAt);
    const d = (out[day] ??= { net: 0, count: 0 });
    d.net += t.netPnl;
    d.count += 1;
  }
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

export const RANGES = ["today", "7d", "30d", "90d", "all"] as const;
export type RangePreset = (typeof RANGES)[number];

export const RANGE_LABELS: Record<RangePreset, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  all: "All time",
};

export function parseRange(v: string | string[] | undefined): RangePreset {
  const s = Array.isArray(v) ? v[0] : v;
  return (RANGES as readonly string[]).includes(s ?? "") ? (s as RangePreset) : "all";
}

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

/** Start of the range (inclusive), or null for all time. */
export function rangeStart(preset: RangePreset, now: Date): Date | null {
  if (preset === "all") return null;
  const daysBack = { today: 0, "7d": 6, "30d": 29, "90d": 89 }[preset];
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: EXCHANGE_TZ,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })
      .formatToParts(now)
      .map((x) => [x.type, Number(x.value)]),
  );
  // Date.UTC normalizes out-of-range days, so subtracting days across month ends works.
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day - daysBack));
  return exchangeMidnight(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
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
