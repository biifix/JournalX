"use server";

import { revalidatePath } from "next/cache";
import { groupFills } from "@/lib/import/group-fills";
import { buildPlan, type PlanInstrument, type PlanTrade } from "@/lib/import/plan";
import { parseTradovateFills } from "@/lib/import/tradovate";
import { createClient } from "@/lib/supabase/server";

const SOURCE = "tradovate";
const MAX_CHARS = 900_000; // stays under the default 1 MB server action body limit

export type PreviewState = { error: string } | { plan: PlanTrade[]; fillCount: number };
export type CommitState = { error: string } | { imported: number; skipped: number };

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function analyze(supabase: Supabase, text: string): Promise<PreviewState> {
  if (text.length > MAX_CHARS) return { error: "That file is too large. Export a shorter date range." };
  const parsed = parseTradovateFills(text);
  if (!parsed.ok) return { error: parsed.error };

  const grouped = groupFills(parsed.fills);

  const { data: instruments, error: instError } = await supabase
    .from("instruments")
    .select("id, symbol, tick_size, tick_value")
    .returns<PlanInstrument[]>();
  if (instError) return { error: `Couldn't load instruments: ${instError.message}` };

  // Which fills are already in the database? Query in chunks to keep the request URL short.
  const ids = grouped.flatMap((t) => t.fills.map((f) => f.externalId));
  const existing = new Set<string>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await supabase
      .from("executions")
      .select("external_id")
      .eq("source", SOURCE)
      .in("external_id", ids.slice(i, i + 200));
    if (error) return { error: `Couldn't check for duplicates: ${error.message}` };
    for (const r of data ?? []) existing.add(r.external_id as string);
  }

  return { plan: buildPlan(grouped, instruments ?? [], existing), fillCount: parsed.fills.length };
}

export async function previewImport(text: string): Promise<PreviewState> {
  return analyze(await createClient(), text);
}

/** Re-analyzes the file on the server (never trusts a client-built plan) and inserts the new trades. */
export async function commitImport(text: string): Promise<CommitState> {
  const supabase = await createClient();
  const result = await analyze(supabase, text);
  if ("error" in result) return result;

  const fresh = result.plan.filter((t) => t.status === "new");
  if (fresh.length === 0) return { error: "Nothing new to import." };

  const { error } = await supabase.rpc("import_trades", {
    p_trades: fresh.map((t) => ({
      instrument_id: t.instrumentId,
      direction: t.direction,
      source: SOURCE,
      fills: t.fills.map((f) => ({
        side: f.side,
        qty: f.qty,
        price: f.price,
        fee: f.fee,
        executed_at: f.executedAt,
        external_id: f.externalId,
      })),
    })),
  });
  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/trades");
  return { imported: fresh.length, skipped: result.plan.length - fresh.length };
}
