import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TradeForm } from "./trade-form";

async function FormWithInstruments() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("instruments")
    .select("id, symbol, name")
    .order("symbol");
  if (error) return <p role="alert">Couldn&apos;t load instruments: {error.message}</p>;
  return <TradeForm instruments={data ?? []} />;
}

export default function NewTradePage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-8">
      <Link href="/" className="text-sm text-neutral-500">
        ← Home
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold">New trade</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <FormWithInstruments />
      </Suspense>
    </main>
  );
}
