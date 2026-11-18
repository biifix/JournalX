import type { Tag } from "@/lib/types";

export function TagBadges({
  tags,
  className = "",
}: {
  tags: Pick<Tag, "kind" | "name">[];
  className?: string;
}) {
  if (!tags.length) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {tags.map((t) => (
        <span
          key={`${t.kind}:${t.name}`}
          title={t.kind === "setup" ? "Setup" : "Mistake"}
          className={`rounded-[4px] px-2.5 py-1 text-[11px] font-medium ${
            t.kind === "setup" ? "bg-accent-soft text-accent" : "bg-neg-soft text-neg"
          }`}
        >
          {t.kind === "mistake" && <span className="sr-only">Mistake: </span>}
          {t.name}
        </span>
      ))}
    </div>
  );
}
