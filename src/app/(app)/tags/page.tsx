import { Suspense } from "react";
import Link from "next/link";
import { PageHeader, buttonSecondary } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Tag } from "@/lib/types";
import { AddTagForm, TagRow } from "./tag-row";
import { TagToast } from "./tag-toast";

export const metadata = { title: "Tags · JournalX" };

const GROUPS = [
  { kind: "setup", title: "Setups", blurb: "The patterns you plan to trade." },
  { kind: "mistake", title: "Mistakes", blurb: "The habits you’re working to change." },
] as const;

async function TagGroups() {
  const supabase = await createClient();
  const [{ data: tags, error }, { data: links }] = await Promise.all([
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
    supabase.from("trade_tags").select("tag_id"),
  ]);
  if (error) return <p role="alert">Couldn&apos;t load tags: {error.message}</p>;

  const uses = new Map<string, number>();
  for (const l of links ?? []) uses.set(l.tag_id as string, (uses.get(l.tag_id as string) ?? 0) + 1);

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {GROUPS.map((g) => {
          const list = (tags ?? []).filter((t) => t.kind === g.kind);
          return (
            <section key={g.kind} className="overflow-hidden rounded-[9px] border border-line bg-surface">
              <div className="flex items-start justify-between gap-4 px-[22px] pb-5 pt-5">
                <div>
                  <h2 className="text-[18px] font-semibold leading-tight">{g.title}</h2>
                  <p className="mt-1.5 text-[13px] text-ink-3">{g.blurb}</p>
                </div>
                <span className="flex h-[26px] shrink-0 items-center rounded-[5px] bg-sidebar px-3.5 text-[11px] font-medium text-ink-3">
                  {list.length} tag{list.length === 1 ? "" : "s"}
                </span>
              </div>
              <ul className="px-[22px]">
                {list.length === 0 ? (
                  <li className="border-t border-line py-5 text-[13px] text-ink-3">No {g.kind} tags yet.</li>
                ) : (
                  list.map((t) => <TagRow key={t.id} id={t.id} kind={g.kind} name={t.name} uses={uses.get(t.id) ?? 0} />)
                )}
              </ul>
              <AddTagForm kind={g.kind} groupLabel={g.title} />
            </section>
          );
        })}
      </div>
      <p className="mt-8 text-[12px] text-ink-3">Renaming a tag updates it everywhere. Deleting a tag never deletes a trade.</p>
    </>
  );
}

export default function TagsPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/trades", label: "Trades" }, { label: "Tags" }]}
        title="Tags"
        subtitle={
          <>
            Give your setups and mistakes a consistent vocabulary.
            <span className="mt-3 block text-[12px]">Changes apply across your trading journal.</span>
          </>
        }
        actions={
          <Link href="/trades" className={buttonSecondary}>
            Back to trades
          </Link>
        }
      />
      <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
        <TagGroups />
      </Suspense>
      <TagToast />
    </>
  );
}
