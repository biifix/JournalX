import { Suspense } from "react";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Tag } from "@/lib/types";
import { RenameForm } from "./rename-form";

export const metadata = { title: "Tags · JournalX" };

async function TagList() {
  const supabase = await createClient();
  const [{ data: tags, error }, { data: links }] = await Promise.all([
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
    supabase.from("trade_tags").select("tag_id"),
  ]);
  if (error) return <p role="alert">Couldn&apos;t load tags: {error.message}</p>;

  const uses = new Map<string, number>();
  for (const l of links ?? []) uses.set(l.tag_id as string, (uses.get(l.tag_id as string) ?? 0) + 1);

  const groups = [
    { kind: "setup", title: "Setups", note: "What you were trading." },
    { kind: "mistake", title: "Mistakes", note: "What went wrong." },
  ] as const;

  if (!tags?.length)
    return (
      <Card>
        <p className="text-ink-2">No tags yet. Add them when you review a trade.</p>
      </Card>
    );

  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => {
        const list = (tags ?? []).filter((t) => t.kind === g.kind);
        return (
          <Card key={g.kind} title={g.title} subtitle={g.note}>
            {list.length === 0 ? (
              <p className="text-[13px] text-ink-3">None yet.</p>
            ) : (
              <ul className="-mx-5 divide-y divide-line">
                {list.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <RenameForm id={t.id} name={t.name} />
                    <Link href={`/trades?tag=${t.id}`} className="text-[12px] font-medium text-accent">
                      {uses.get(t.id) ?? 0} trade{uses.get(t.id) === 1 ? "" : "s"} →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export default function TagsPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/trades", label: "Trades" }, { label: "Tags" }]}
        title="Tags"
        subtitle="Rename a tag and every trade that uses it updates."
      />
      <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
        <TagList />
      </Suspense>
    </>
  );
}
