"use client";

import { useRouter } from "next/navigation";
import { fieldClass } from "@/components/ui";

/** Native date input that opens that day's journal entry. */
export function DateJump({ max }: { max?: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-[12px] text-ink-3">
      Jump to date
      <input
        type="date"
        max={max}
        onChange={(e) => e.target.value && router.push(`/daily/${e.target.value}`)}
        className={`${fieldClass} !w-auto !py-1.5 !text-[13px]`}
      />
    </label>
  );
}
