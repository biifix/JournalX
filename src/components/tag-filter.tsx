import Link from "next/link";
import { tagQuery, toggleTag } from "@/lib/tag-filter";
import type { Tag } from "@/lib/types";

/**
 * Filter bar for the trades list. Each chip is a plain link that adds or removes its tag in the URL
 * (`?tag=…`), so it works without JavaScript and a filtered view can be bookmarked or shared.
 */
export function TagFilter({ tags, chosen }: { tags: Tag[]; chosen: string[] }) {
  const groups = [
    { kind: "setup" as const, label: "Setups", on: "bg-accent text-accent-ink", off: "bg-accent-soft text-accent" },
    { kind: "mistake" as const, label: "Mistakes", on: "bg-neg text-accent-ink", off: "bg-neg-soft text-neg" },
  ]
    .map((g) => ({ ...g, tags: tags.filter((t) => t.kind === g.kind) }))
    .filter((g) => g.tags.length > 0);
  if (!groups.length) return null;

  return (
    <nav aria-label="Filter by tag" className="mb-4 flex flex-col gap-3 rounded-[9px] border border-line bg-surface p-4">
      {groups.map((g) => (
        <div key={g.kind} className="flex flex-wrap items-center gap-2">
          <span className="w-[72px] text-[12px] font-medium text-ink-2">{g.label}</span>
          {g.tags.map((t) => {
            const active = chosen.includes(t.id);
            return (
              <Link
                key={t.id}
                href={`/trades${tagQuery(toggleTag(chosen, t.id))}`}
                aria-pressed={active}
                scroll={false}
                className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium focus-visible:outline-accent ${active ? g.on : g.off}`}
              >
                {active && <span aria-hidden>✓ </span>}
                {t.name}
              </Link>
            );
          })}
        </div>
      ))}
      {chosen.length > 0 && (
        <p className="text-[12px] text-ink-3">
          Same kind matches any, different kinds must both match.{" "}
          <Link href="/trades" className="font-medium text-accent">
            Clear filter
          </Link>
        </p>
      )}
    </nav>
  );
}
