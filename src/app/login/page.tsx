"use client";

import { useActionState } from "react";
import { signInWithEmail, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    signInWithEmail,
    {},
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Sign in to JournalX</h1>
      {state.sent ? (
        <p>Check your email for a sign-in link.</p>
      ) : (
        <form action={action} className="flex flex-col gap-3">
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="rounded border border-neutral-400 bg-transparent px-3 py-2"
          />
          <button
            disabled={pending}
            className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {pending ? "Sending…" : "Email me a sign-in link"}
          </button>
          {state.error && (
            <p role="alert" className="text-sm text-red-600">
              {state.error}
            </p>
          )}
        </form>
      )}
    </main>
  );
}
