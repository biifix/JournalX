"use server";

import { revalidatePath } from "next/cache";
import { parseTagName } from "@/lib/tag-input";
import { createClient } from "@/lib/supabase/server";

export type RenameState = { error?: string; saved?: string };

export async function renameTag(id: string, _prev: RenameState, formData: FormData): Promise<RenameState> {
  const parsed = parseTagName(String(formData.get("name") ?? ""));
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { data: tag } = await supabase.from("tags").select("id, kind, name").eq("id", id).maybeSingle();
  if (!tag) return { error: "Tag not found." };
  if (tag.name === parsed.name) return { saved: parsed.name };

  // Names are unique per kind, ignoring case. Changing only the capitalization of this same tag is fine.
  const { data: same } = await supabase.from("tags").select("id, name").eq("kind", tag.kind);
  if ((same ?? []).some((t) => t.id !== id && t.name.toLowerCase() === parsed.name.toLowerCase()))
    return { error: `You already have a ${tag.kind} tag called "${parsed.name}".` };

  const { error } = await supabase.from("tags").update({ name: parsed.name }).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/tags");
  revalidatePath("/trades");
  revalidatePath("/trades/[id]", "page");
  revalidatePath("/");
  return { saved: parsed.name };
}
