"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveTagIds } from "@/lib/tags";

export type EditState = { error?: string; saved?: boolean };

export async function updateTrade(
  id: string,
  _prev: EditState,
  formData: FormData,
): Promise<EditState> {
  const ratingRaw = String(formData.get("rating") ?? "").trim();
  let rating: number | null = null;
  if (ratingRaw) {
    rating = Number(ratingRaw);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      return { error: "Rating must be 1 to 5." };
  }
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const supabase = await createClient();

  const tags = await resolveTagIds(supabase, formData);
  if (!tags.ok) return { error: tags.error };

  const { data, error } = await supabase
    .from("trades")
    .update({ rating, notes })
    .eq("id", id)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Trade not found." };

  const { error: tagError } = await supabase.rpc("set_trade_tags", {
    p_trade_id: id,
    p_tag_ids: tags.ids,
  });
  if (tagError) return { error: `Notes saved, but tags failed: ${tagError.message}` };

  revalidatePath("/trades");
  revalidatePath(`/trades/${id}`);
  return { saved: true };
}

export async function deleteTrade(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("trades").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/trades");
  redirect("/trades");
}
