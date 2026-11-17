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
          className={`rounded-full px-2.5 py-0.5 text-xs ${
            t.kind === "setup"
              ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
          }`}
        >
          {t.name}
        </span>
      ))}
    </div>
  );
}
