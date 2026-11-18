import { Suspense } from "react";
import { PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Tag } from "@/lib/types";
import { TradeForm, type InstrumentOption } from "./trade-form";

export const metadata = { title: "Add trade · JournalX" };

async function FormWithData() {
  const supabase = await createClient();
  const [instruments, tags] = await Promise.all([
    supabase
      .from("instruments")
      .select("id, symbol, name, tick_size, tick_value")
      .order("symbol")
      .returns<InstrumentOption[]>(),
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
  ]);
  const error = instruments.error ?? tags.error;
  if (error) return <p role="alert">Couldn&apos;t load form data: {error.message}</p>;
  return <TradeForm instruments={instruments.data ?? []} tags={tags.data ?? []} />;
}

export default function NewTradePage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/trades", label: "Trades" }, { label: "Add trade" }]}
        title="Add Trade"
        subtitle="Capture the numbers. Keep the reasoning."
      />
      <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
        <FormWithData />
      </Suspense>
    </>
  );
}
