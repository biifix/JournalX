"use client";

import { useActionState, useState } from "react";
import {
  signInWithEmail,
  signInWithPassword,
  type LoginState,
} from "./actions";

import { buttonPrimary, fieldClass } from "@/components/ui";

const input = fieldClass;
const primary = buttonPrimary;

export default function LoginPage() {
  const [mode, setMode] = useState<"password" | "link">("password");
  const [pwState, pwAction, pwPending] = useActionState<LoginState, FormData>(
    signInWithPassword,
    {},
  );
  const [linkState, linkAction, linkPending] = useActionState<
    LoginState,
    FormData
  >(signInWithEmail, {});

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg p-6 text-ink">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-[9px] border border-line bg-surface p-7">
        <div>
          <h1 className="text-[22px] font-semibold">Sign in to JournalX</h1>
          <p className="mt-1 text-[13px] text-ink-3">
            Your edge starts with an honest review.
          </p>
        </div>

        {mode === "password" ? (
          <form action={pwAction} className="flex flex-col gap-3">
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className={input}
            />
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Password"
              className={input}
            />
            <button disabled={pwPending} className={primary}>
              {pwPending ? "Signing in…" : "Sign in"}
            </button>
            {pwState.error && (
              <p role="alert" className="text-sm text-neg">
                {pwState.error}
              </p>
            )}
          </form>
        ) : linkState.sent ? (
          <p>Check your email for a sign-in link.</p>
        ) : (
          <form action={linkAction} className="flex flex-col gap-3">
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className={input}
            />
            <button disabled={linkPending} className={primary}>
              {linkPending ? "Sending…" : "Email me a sign-in link"}
            </button>
            {linkState.error && (
              <p role="alert" className="text-sm text-neg">
                {linkState.error}
              </p>
            )}
          </form>
        )}

        <button
          type="button"
          onClick={() => setMode(mode === "password" ? "link" : "password")}
          className="text-[13px] text-ink-3 underline"
        >
          {mode === "password"
            ? "Use an email link instead"
            : "Use a password instead"}
        </button>
        <a href="/demo" className="text-sm text-accent underline">Explore the demo with sample trades</a>
      </div>
    </main>
  );
}
