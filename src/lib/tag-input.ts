export const MAX_TAG_LENGTH = 40;
export const MAX_NEW_TAGS = 10;

export type TagNamesResult =
  | { ok: true; names: string[] }
  | { ok: false; error: string };

/** Parses "FOMO, late entry\nrevenge" into unique (case-insensitive) trimmed names. */
export function parseTagNames(raw: string | null | undefined): TagNamesResult {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const part of (raw ?? "").split(/[,\n]/)) {
    const name = part.trim().replace(/\s+/g, " ");
    if (!name) continue;
    if (name.length > MAX_TAG_LENGTH)
      return { ok: false, error: `Tag names can be at most ${MAX_TAG_LENGTH} characters.` };
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  if (names.length > MAX_NEW_TAGS)
    return { ok: false, error: `Add at most ${MAX_NEW_TAGS} new tags at a time.` };
  return { ok: true, names };
}

export type TagNameResult = { ok: true; name: string } | { ok: false; error: string };

export const TAG_NAME_RULE = "Use 1–40 characters with no commas.";

/** One tag name for adding or renaming: trimmed, inner spaces collapsed, 1 to 40 characters, no commas. */
export function parseTagName(raw: string | null | undefined): TagNameResult {
  const name = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.includes(",") || name.length > MAX_TAG_LENGTH) return { ok: false, error: TAG_NAME_RULE };
  return { ok: true, name };
}
