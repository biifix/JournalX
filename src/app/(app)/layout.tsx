import { Suspense } from "react";
import Link from "next/link";
import { SidebarNav } from "@/components/sidebar-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

async function UserEmail() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <>{String(data?.claims?.email ?? "")}</>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-bg text-ink">
      <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col border-r border-line bg-sidebar md:flex">
        <div className="px-6 pb-6 pt-8">
          <Link href="/" className="text-[17px] font-semibold leading-none">
            JournalX
          </Link>
          <p className="mt-2 text-[10px] font-medium tracking-[1.3px] text-ink-3">TRADING JOURNAL</p>
        </div>
        <p className="mb-2 px-6 text-[10px] font-semibold tracking-[1px] text-ink-3">WORKSPACE</p>
        <Suspense fallback={<div className="h-[92px]" aria-hidden />}>
          <SidebarNav />
        </Suspense>

        <div className="mt-auto flex flex-col gap-4 p-4">
          <div className="rounded-lg bg-surface-2 p-4 text-[12px] leading-5 text-ink-3">
            <p className="font-medium text-ink">
              A little reflection.
              <br />
              A better next trade.
            </p>
            <p className="mt-2">Review your process, not just your P&amp;L.</p>
          </div>
          <ThemeToggle />
          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <div className="min-w-0 text-[12px]">
              <p className="truncate font-medium text-ink">
                <Suspense fallback="…">
                  <UserEmail />
                </Suspense>
              </p>
              <p className="text-ink-3">Personal workspace</p>
            </div>
            <form action={signOut}>
              <button className="shrink-0 whitespace-nowrap rounded-md border border-line px-2 py-1 text-[12px] text-ink-2 hover:bg-surface-2">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar: the sidebar is hidden below md */}
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-sidebar px-4 py-3 md:hidden">
          <Link href="/" className="font-semibold">
            JournalX
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/">Dashboard</Link>
            <Link href="/trades">Trades</Link>
            <Link href="/daily">Daily bias</Link>
          </nav>
          <ThemeToggle className="w-full max-w-[160px]" />
        </header>
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 md:px-8 md:py-7">{children}</main>
      </div>
    </div>
  );
}
