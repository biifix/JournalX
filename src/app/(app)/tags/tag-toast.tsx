"use client";

import { useEffect, useState } from "react";

const EVENT = "tag-toast";

/** Show a short confirmation at the bottom right of the Tags page. */
export function showTagToast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

/** Listens for showTagToast and displays the message for a few seconds. Rendered once on the page. */
export function TagToast() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(null), 5000);
    };
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener(EVENT, on);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed bottom-6 right-6 z-40 w-[480px] max-w-[calc(100vw-48px)]">
      {message && (
        <p className="rounded-[7px] border border-accent/40 bg-accent-soft px-4 py-3.5 text-[13px] font-medium text-ink">{message}</p>
      )}
    </div>
  );
}
