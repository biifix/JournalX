// Filtering trades by tag. Within one kind (setups, or mistakes) a trade matches ANY chosen tag;
// across kinds it must match both. So "ORB or Breakout" + "FOMO" means an ORB-or-Breakout trade that was also FOMO.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tag ids from the URL (`?tag=a&tag=b`): valid, unique, in order. */
export function parseTagParam(v: string | string[] | undefined): string[] {
  const list = v === undefined ? [] : Array.isArray(v) ? v : [v];
  return [...new Set(list.filter((x) => UUID.test(x)))];
}

/** The URL query for a set of chosen tag ids (empty when none). */
export function tagQuery(ids: string[]): string {
  return ids.length ? `?${ids.map((id) => `tag=${id}`).join("&")}` : "";
}

/** Add the tag if it isn't chosen, remove it if it is. */
export function toggleTag(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

export function matchesTagFilter(
  tradeTagIds: ReadonlySet<string>,
  chosen: { setup: string[]; mistake: string[] },
): boolean {
  const ok = (group: string[]) => group.length === 0 || group.some((id) => tradeTagIds.has(id));
  return ok(chosen.setup) && ok(chosen.mistake);
}
