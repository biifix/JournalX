"use client";

import { useActionState, useState } from "react";
import {
  signInWithEmail,
  signInWithPassword,
  type LoginState,
} from "./actions";

const input = "rounded border border-neutral-400 bg-transparent px-3 py-2";
const primary =
  "rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black";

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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Sign in to JournalX</h1>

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
            <p role="alert" className="text-sm text-red-600">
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
            <p role="alert" className="text-sm text-red-600">
              {linkState.error}
            </p>
          )}
        </form>
      )}

      <button
        type="button"
        onClick={() => setMode(mode === "password" ? "link" : "password")}
        className="text-sm text-neutral-500 underline"
      >
        {mode === "password" ? "Use an email link instead" : "Use a password instead"}
      </button>
    </main>
  );
}
