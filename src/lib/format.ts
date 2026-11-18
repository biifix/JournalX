const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  signDisplay: "exceptZero",
});

export function formatMoney(n: number | null | undefined): string {
  return n == null ? "—" : usd.format(n);
}

export function formatR(n: number | null | undefined): string {
  return n == null ? "—" : `${n > 0 ? "+" : ""}${n.toFixed(2)}R`;
}

/** Futures trade in exchange time; display in America/Chicago per docs/data-model.md. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return (
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso)) + " CT"
  );
}

export function formatPct(n: number | null | undefined): string {
  return n == null ? "—" : `${(n * 100).toFixed(1)}%`;
}

/** Money without a forced sign, for axis ticks: full under 10,000, compact above. */
export function formatAxisMoney(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 10_000)
    return `${sign}$${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(abs)}`;
  return `${sign}$${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function pnlClass(n: number | null | undefined): string {
  if (n == null || n === 0) return "";
  return n > 0 ? "text-pos" : "text-neg";
}
