"use server";

import { createClient } from "@/lib/supabase/server";
import { parseTradeForm } from "@/lib/trade-input";

export type CreateTradeState = { error?: string; savedId?: string };

export async function createTrade(
  _prev: CreateTradeState,
  formData: FormData,
): Promise<CreateTradeState> {
  const raw: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string") raw[k] = v;
  });

  const parsed = parseTradeForm(raw);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_trade", parsed.args);
  if (error) return { error: error.message };
  return { savedId: data as string };
}
