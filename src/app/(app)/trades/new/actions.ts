"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { resolveTagIds } from "@/lib/tags";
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

  const tags = await resolveTagIds(supabase, formData);
  if (!tags.ok) return { error: tags.error };

  const { data, error } = await supabase.rpc("create_trade", parsed.args);
  if (error) return { error: error.message };
  const savedId = data as string;

  if (tags.ids.length) {
    const { error: tagError } = await supabase.rpc("set_trade_tags", {
      p_trade_id: savedId,
      p_tag_ids: tags.ids,
    });
    if (tagError)
      return {
        savedId,
        error: `Trade saved, but tags failed: ${tagError.message}. Add them from the trade page.`,
      };
  }

  revalidatePath("/trades");
  revalidatePath("/trades/new");
  return { savedId };
}
