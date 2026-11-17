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

export function pnlClass(n: number | null | undefined): string {
  if (n == null || n === 0) return "";
  return n > 0 ? "text-green-600" : "text-red-600";
}
