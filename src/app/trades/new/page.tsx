import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Tag } from "@/lib/types";
import { TradeForm } from "./trade-form";

async function FormWithData() {
  const supabase = await createClient();
  const [instruments, tags] = await Promise.all([
    supabase.from("instruments").select("id, symbol, name").order("symbol"),
    supabase.from("tags").select("id, kind, name").order("name").returns<Tag[]>(),
  ]);
  const error = instruments.error ?? tags.error;
  if (error) return <p role="alert">Couldn&apos;t load form data: {error.message}</p>;
  return <TradeForm instruments={instruments.data ?? []} tags={tags.data ?? []} />;
}

export default function NewTradePage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-8">
      <Link href="/" className="text-sm text-neutral-500">
        ← Home
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold">New trade</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <FormWithData />
      </Suspense>
    </main>
  );
}
