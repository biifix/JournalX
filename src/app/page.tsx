import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./login/actions";

async function UserEmail() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <>Signed in as {String(data?.claims?.email ?? "unknown")}</>;
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl p-8">
      <h1 className="text-3xl font-semibold">JournalX</h1>
      <p className="mt-2 text-neutral-500">
        <Suspense fallback="Loading…">
          <UserEmail />
        </Suspense>
      </p>
      <nav className="mt-4 flex gap-4">
        <Link href="/trades" className="underline">
          Trades
        </Link>
        <Link href="/trades/new" className="underline">
          Log a trade
        </Link>
      </nav>
      <form action={signOut} className="mt-4">
        <button className="rounded border border-neutral-400 px-3 py-1.5">
          Sign out
        </button>
      </form>
    </main>
  );
}
