"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleanEmotions } from "@/lib/emotions";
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
  const emotions = cleanEmotions(formData.getAll("emotions"));
  const emotionNotes = String(formData.get("emotion_notes") ?? "").trim() || null;
  if ((emotionNotes?.length ?? 0) > 10000) return { error: "Emotion notes can be up to 10,000 characters." };
  const pros = String(formData.get("pros") ?? "").trim() || null;
  const cons = String(formData.get("cons") ?? "").trim() || null;
  if ((pros?.length ?? 0) > 10000 || (cons?.length ?? 0) > 10000)
    return { error: "Pros and cons can be up to 10,000 characters each." };

  const supabase = await createClient();

  const tags = await resolveTagIds(supabase, formData);
  if (!tags.ok) return { error: tags.error };

  const { data, error } = await supabase
    .from("trades")
    .update({ rating, notes, pros, cons, emotions, emotion_notes: emotionNotes })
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
  // The database rows go with the trade, but the files in storage don't, so remove them first.
  const { data: files } = await supabase.from("trade_images").select("path").eq("trade_id", id);
  if (files?.length)
    await supabase.storage.from("trade-images").remove(files.map((f) => f.path as string));
  const { error } = await supabase.from("trades").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/trades");
  redirect("/trades");
}
