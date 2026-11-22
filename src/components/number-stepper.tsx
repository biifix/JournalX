"use client";

import { useRef } from "react";

/**
 * Whole-number input with themed − and + buttons in place of the browser's spinner arrows.
 * The buttons fire a real `input` event, so form-level onChange handlers (like the live P&L preview) still run.
 */
export function NumberStepper({
  id,
  name,
  min = 1,
  required,
}: {
  id?: string;
  name: string;
  min?: number;
  required?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  function step(delta: 1 | -1) {
    const el = ref.current;
    if (!el) return;
    if (delta === 1) el.stepUp();
    else el.stepDown();
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.focus();
  }

  const btn =
    "flex h-full w-10 shrink-0 items-center justify-center text-[18px] leading-none text-ink-2 hover:bg-surface-2 hover:text-ink focus-visible:outline-accent";

  return (
    <div className="flex h-[42px] items-stretch overflow-hidden rounded-[6px] border border-line bg-field focus-within:outline focus-within:outline-2 focus-within:outline-accent">
      <button type="button" aria-label="Decrease contracts" onClick={() => step(-1)} className={`${btn} border-r border-line`}>
        −
      </button>
      <input
        ref={ref}
        id={id}
        name={name}
        type="number"
        min={min}
        step={1}
        required={required}
        inputMode="numeric"
        className="min-w-0 flex-1 bg-transparent px-3 text-center text-[14px] tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button type="button" aria-label="Increase contracts" onClick={() => step(1)} className={`${btn} border-l border-line`}>
        +
      </button>
    </div>
  );
}
