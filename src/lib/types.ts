// Row shapes for queries used by the app. Replace with generated Supabase types later.

export interface TradeSummary {
  id: string;
  symbol: string;
  direction: "long" | "short";
  planned_stop_price: number | null;
  rating: number | null;
  notes: string | null;
  created_at: string;
  point_value: number;
  entry_qty: number;
  exit_qty: number;
  avg_entry: number | null;
  avg_exit: number | null;
  fees: number;
  opened_at: string | null;
  closed_at: string | null;
  is_closed: boolean;
  gross_pnl: number | null;
  net_pnl: number | null;
  risk_amount: number | null;
  r_multiple: number | null;
}

export interface Tag {
  id: string;
  kind: "setup" | "mistake";
  name: string;
}

export interface Execution {
  id: string;
  side: "buy" | "sell";
  qty: number;
  price: number;
  fee: number;
  executed_at: string;
}
