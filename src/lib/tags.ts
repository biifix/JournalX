import type { SupabaseClient } from "@supabase/supabase-js";
import { parseTagNames } from "./tag-input";

export type TagIdsResult = { ok: true; ids: string[] } | { ok: false; error: string };

/**
 * Collects tag ids from a tag-picker form: checked existing tags (`tag_id`) plus
 * comma-separated new names (`new_setup`, `new_mistake`), creating missing tags.
 */
export async function resolveTagIds(
  supabase: SupabaseClient,
  formData: FormData,
): Promise<TagIdsResult> {
  const ids = new Set(formData.getAll("tag_id").map(String));

  for (const kind of ["setup", "mistake"] as const) {
    const parsed = parseTagNames(String(formData.get(`new_${kind}`) ?? ""));
    if (!parsed.ok) return parsed;
    for (const name of parsed.names) {
      const { data, error } = await supabase.rpc("get_or_create_tag", {
        p_kind: kind,
        p_name: name,
      });
      if (error) return { ok: false, error: error.message };
      ids.add(data as string);
    }
  }
  return { ok: true, ids: [...ids] };
}
