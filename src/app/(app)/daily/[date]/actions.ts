"use server";

import { revalidatePath } from "next/cache";
import { asBias, asOutcome } from "@/lib/daily";
import { parseDay } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export type DailyState = { error?: string; saved?: boolean };

const MAX = 10000;
const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim() || null;

export async function saveDaily(date: string, _prev: DailyState, formData: FormData): Promise<DailyState> {
  const day = parseDay(date);
  if (!day) return { error: "That isn't a valid date." };

  const biasRaw = String(formData.get("bias") ?? "");
  const outcomeRaw = String(formData.get("outcome") ?? "");
  const bias = asBias(biasRaw);
  const outcome = asOutcome(outcomeRaw);
  if (biasRaw && !bias) return { error: "Pick Bullish, Bearish or Neutral." };
  if (outcomeRaw && !outcome) return { error: "Pick how the bias played out." };

  const note = text(formData, "note");
  const key_levels = text(formData, "key_levels");
  const recap = text(formData, "recap");
  if ([note, key_levels, recap].some((v) => (v?.length ?? 0) > MAX)) return { error: "Each box can hold up to 10,000 characters." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "You're signed out. Sign in again." };

  const { error } = await supabase.from("daily_notes").upsert(
    { user_id: auth.user.id, note_date: day, bias, note: note ?? "", key_levels, outcome, recap },
    { onConflict: "user_id,note_date" },
  );
  if (error) return { error: error.message };

  revalidatePath("/daily");
  revalidatePath(`/daily/${day}`);
  revalidatePath("/");
  return { saved: true };
}
