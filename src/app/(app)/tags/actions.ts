"use server";

import { revalidatePath } from "next/cache";
import { parseTagName } from "@/lib/tag-input";
import { createClient } from "@/lib/supabase/server";

/** `reason` tells the form which helper line to show under the message. */
export type TagFormState = { error?: string; reason?: "duplicate" | "invalid"; saved?: string };
export type RenameState = TagFormState;
export type AddState = TagFormState;

type Kind = "setup" | "mistake";

function refresh() {
  revalidatePath("/tags");
  revalidatePath("/trades");
  revalidatePath("/trades/[id]", "page");
  revalidatePath("/");
}

/** Names are unique per kind, ignoring case. `exceptId` lets a tag keep (or re-capitalize) its own name. */
async function isDuplicate(kind: Kind, name: string, exceptId?: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("tags").select("id, name").eq("kind", kind);
  return (data ?? []).some((t) => t.id !== exceptId && t.name.toLowerCase() === name.toLowerCase());
}

const duplicateMessage = (kind: Kind) => `A ${kind} with this name already exists.`;

export async function renameTag(id: string, _prev: TagFormState, formData: FormData): Promise<TagFormState> {
  const parsed = parseTagName(String(formData.get("name") ?? ""));
  if (!parsed.ok) return { error: parsed.error, reason: "invalid" };

  const supabase = await createClient();
  const { data: tag } = await supabase.from("tags").select("id, kind, name").eq("id", id).maybeSingle();
  if (!tag) return { error: "Tag not found." };
  if (tag.name === parsed.name) return { saved: parsed.name };
  if (await isDuplicate(tag.kind as Kind, parsed.name, id))
    return { error: duplicateMessage(tag.kind as Kind), reason: "duplicate" };

  const { error } = await supabase.from("tags").update({ name: parsed.name }).eq("id", id);
  if (error) return { error: error.message };

  refresh();
  return { saved: parsed.name };
}

export async function createTag(kind: Kind, _prev: TagFormState, formData: FormData): Promise<TagFormState> {
  if (kind !== "setup" && kind !== "mistake") return { error: "Unknown tag kind." };
  const parsed = parseTagName(String(formData.get("name") ?? ""));
  if (!parsed.ok) return { error: parsed.error, reason: "invalid" };
  if (await isDuplicate(kind, parsed.name)) return { error: duplicateMessage(kind), reason: "duplicate" };

  const supabase = await createClient();
  const { error } = await supabase.from("tags").insert({ kind, name: parsed.name });
  if (error) return { error: error.message };

  refresh();
  return { saved: parsed.name };
}

/**
 * Delete a tag. Its links to trades go with it (the database cascades), so those trades keep everything else
 * and simply lose this tag. Returns how many trades had it, for the confirmation message.
 */
export async function deleteTag(id: string): Promise<{ removed: number }> {
  const supabase = await createClient();
  const { count } = await supabase.from("trade_tags").select("trade_id", { count: "exact", head: true }).eq("tag_id", id);
  const { data, error } = await supabase.from("tags").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Tag not found.");
  refresh();
  return { removed: count ?? 0 };
}
