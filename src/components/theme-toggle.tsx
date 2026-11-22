"use client";

import { useEffect, useState } from "react";

type Choice = "light" | "dark" | "system";

const icon = {
  className: "size-4",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const OPTIONS: { id: Choice; label: string; glyph: React.ReactNode }[] = [
  {
    id: "light",
    label: "Light",
    glyph: (
      <svg {...icon}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ),
  },
  {
    id: "dark",
    label: "Dark",
    glyph: (
      <svg {...icon}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    ),
  },
  {
    id: "system",
    label: "System",
    glyph: (
      <svg {...icon}>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    ),
  },
];

const EVENT = "journalx-theme";

function save(choice: Choice) {
  const root = document.documentElement;
  if (choice === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", choice);
  try {
    if (choice === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", choice);
  } catch {
    // Storage can be blocked; the choice still applies until the page is reloaded.
  }
  // Tell any other ThemeToggle on the page (the sidebar and the phone header both mount one).
  window.dispatchEvent(new CustomEvent(EVENT, { detail: choice }));
}

/** Light / Dark / System switch. The inline script in the root layout applies a saved choice before first paint. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [choice, setChoice] = useState<Choice>("system");

  // Read the saved choice after mount: the server can't know it, and reading it during render would mismatch.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light" || saved === "dark") setChoice(saved); // eslint-disable-line react-hooks/set-state-in-effect
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onChange = (e: Event) => setChoice((e as CustomEvent<Choice>).detail);
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`flex rounded-[7px] border border-line bg-surface p-0.5 ${className}`}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={choice === o.id}
          aria-label={o.label}
          title={o.label}
          onClick={() => save(o.id)}
          className={`flex flex-1 items-center justify-center rounded-[5px] px-2.5 py-1.5 ${
            choice === o.id ? "bg-accent-soft text-accent" : "text-ink-3 hover:bg-surface-2 hover:text-ink"
          }`}
        >
          {o.glyph}
        </button>
      ))}
    </div>
  );
}
