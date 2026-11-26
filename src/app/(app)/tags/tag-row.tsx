"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { MAX_TAG_LENGTH } from "@/lib/tag-input";
import { createTag, deleteTag, renameTag, type TagFormState } from "./actions";
import { showTagToast } from "./tag-toast";

type Kind = "setup" | "mistake";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const menuItem =
  "block h-10 w-full rounded-[4px] px-3 text-left text-[13px] font-medium hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none";
const secondaryBtn =
  "h-[38px] rounded-[6px] border border-line bg-bg px-4 text-[12px] font-semibold text-ink hover:bg-surface-2";

/** Confirmation before deleting a tag. A native <dialog> gives focus trapping, Esc to close and focus return. */
function DeleteDialog({
  kind,
  name,
  uses,
  busy,
  onCancel,
  onConfirm,
}: {
  kind: Kind;
  name: string;
  uses: number;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-tag-title"
      onClose={onCancel}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto w-[512px] max-w-[92vw] rounded-[10px] border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-black/60"
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-neg">Delete {kind} tag</p>
      <h3 id="delete-tag-title" className="mt-2 text-[21px] font-semibold leading-tight">
        Delete “{name}”?
      </h3>
      <p className="mt-4 text-[14px]">
        {uses > 0 ? `This tag will be removed from ${plural(uses, "trade")}.` : "This tag isn’t used on any trades."}
      </p>
      <p className="mt-3 text-[13px] text-ink-3">
        Your trades and all their other details will stay unchanged.
        <br />
        This action can’t be undone.
      </p>
      <div className="mt-8 flex justify-end gap-3">
        <button type="button" autoFocus onClick={() => ref.current?.close()} className={`${secondaryBtn} w-24`}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="h-[38px] rounded-[6px] bg-neg px-5 text-[12px] font-semibold text-bg hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Deleting…" : "Delete tag"}
        </button>
      </div>
    </dialog>
  );
}

/** Helper lines for a form that failed: the message, then a hint for what to do. */
function problemHint(reason: TagFormState["reason"]) {
  return reason === "duplicate" ? "Names are checked without capitalization." : "Choose a different name, then try again.";
}

/** One tag: name and trade count, with a ⋯ menu (Rename, Delete). Rename swaps the row for an input in place. */
export function TagRow({ id, kind, name, uses }: { id: string; kind: Kind; name: string; uses: number }) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [value, setValue] = useState(name);
  const [deleting, startDelete] = useTransition();
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const [state, action, pending] = useActionState<TagFormState, FormData>(async (prev, formData) => {
    const result = await renameTag(id, prev, formData);
    if (result.saved) setEditing(false);
    return result;
  }, {});

  // Close the menu on an outside click or Escape (Escape returns focus to the button).
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  function arrows(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  }

  function confirmDelete() {
    startDelete(async () => {
      try {
        const { removed } = await deleteTag(id);
        showTagToast(removed > 0 ? `Tag deleted. Removed from ${plural(removed, "trade")}.` : "Tag deleted.");
      } catch (e) {
        showTagToast(e instanceof Error ? e.message : "Couldn’t delete the tag.");
      } finally {
        setConfirming(false);
      }
    });
  }

  if (editing) {
    return (
      <li className="border-t border-line py-3">
        <form action={action} className="flex flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor={`tag-${id}`}>
            Tag name
          </label>
          <div className="relative min-w-[200px] flex-1">
            <input
              id={`tag-${id}`}
              name="name"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={MAX_TAG_LENGTH}
              required
              autoFocus
              aria-invalid={state.error ? true : undefined}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              className={`h-[38px] w-full rounded-[6px] border-[1.5px] bg-bg pl-2.5 pr-14 text-[13px] text-ink focus:outline-none ${
                state.error ? "border-neg" : "border-accent"
              }`}
            />
            <span aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-ink-3">
              {value.length}/{MAX_TAG_LENGTH}
            </span>
          </div>
          <button
            disabled={pending}
            className="h-[38px] w-[76px] shrink-0 rounded-[6px] bg-accent text-[12px] font-semibold text-accent-ink hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => {
              setValue(name);
              setEditing(false);
            }}
            className={`${secondaryBtn} w-[134px] shrink-0`}
          >
            Cancel
          </button>
        </form>
        {state.error ? (
          <p role="alert" className="mt-2.5 text-[11px] text-neg">
            {state.error} <span className="text-ink-3">{problemHint(state.reason)}</span>
          </p>
        ) : (
          <p className="mt-2.5 text-[11px] text-ink-3">{plural(uses, "trade")} · Enter to save · Esc to cancel</p>
        )}
      </li>
    );
  }

  return (
    <li className={`flex h-16 items-center justify-between gap-3 border-t border-line ${deleting ? "opacity-50" : ""}`}>
      <span className="min-w-0 truncate text-[14px] font-medium">{name}</span>
      <div className="flex shrink-0 items-center gap-[30px]">
        <Link
          href={`/trades?tag=${id}`}
          aria-label={`${plural(uses, "trade")} tagged ${name}`}
          className="flex h-[26px] w-[88px] items-center justify-center rounded-[4px] bg-sidebar text-[11px] font-medium text-ink-3 hover:text-ink"
        >
          {plural(uses, "trade")}
        </Link>
        <div ref={wrap} className="relative" onKeyDown={arrows}>
          <button
            ref={trigger}
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Actions for ${name}`}
            onClick={() => setOpen((o) => !o)}
            className="flex size-8 items-start justify-center rounded-[5px] text-[23px] leading-[1.35] text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline-accent"
          >
            ⋯
          </button>
          {open && (
            <div
              role="menu"
              aria-label={`${name} actions`}
              className="absolute right-0 top-full z-20 mt-1 w-[184px] rounded-[7px] border border-line bg-surface p-[5px] shadow-lg"
            >
              <button
                role="menuitem"
                type="button"
                autoFocus
                onClick={() => {
                  setOpen(false);
                  setValue(name);
                  setEditing(true);
                }}
                className={`${menuItem} text-ink`}
              >
                Rename
              </button>
              <button
                role="menuitem"
                type="button"
                onClick={() => {
                  setOpen(false);
                  setConfirming(true);
                }}
                className={`${menuItem} text-neg`}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
      {confirming && (
        <DeleteDialog kind={kind} name={name} uses={uses} busy={deleting} onCancel={() => setConfirming(false)} onConfirm={confirmDelete} />
      )}
    </li>
  );
}

/** The "Add a setup tag" strip at the bottom of a group. */
export function AddTagForm({ kind, groupLabel }: { kind: Kind; groupLabel: string }) {
  const [state, action, pending] = useActionState<TagFormState, FormData>(async (prev, formData) => {
    const result = await createTag(kind, prev, formData);
    if (result.saved) showTagToast(`Added the ${kind} tag “${result.saved}”.`);
    return result;
  }, {});
  return (
    <form action={action} key={state.saved ?? "new"} className="border-t border-line bg-sidebar px-[22px] pb-5 pt-4">
      <label htmlFor={`add-${kind}`} className="text-[12px] font-medium">
        Add a {kind} tag
      </label>
      <div className="mt-2.5 flex flex-wrap items-center gap-3">
        <input
          id={`add-${kind}`}
          name="name"
          placeholder={`New ${kind} name`}
          maxLength={MAX_TAG_LENGTH}
          required
          aria-invalid={state.error ? true : undefined}
          className={`h-10 w-[360px] max-w-full flex-1 rounded-[6px] border bg-bg px-[11px] text-[13px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-accent ${
            state.error ? "border-neg" : "border-line"
          }`}
        />
        <button
          disabled={pending}
          className="h-10 w-[150px] rounded-[6px] bg-accent text-[13px] font-semibold text-accent-ink hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Adding…" : "+  Add tag"}
        </button>
      </div>
      {state.error ? (
        <>
          <p role="alert" className="mt-3 text-[11px] text-neg">
            {state.error}
          </p>
          <p className="mt-1.5 text-[11px] text-ink-3">{problemHint(state.reason)}</p>
        </>
      ) : (
        <>
          <p className="mt-3 text-[11px] text-ink-3">1–{MAX_TAG_LENGTH} characters. No commas.</p>
          <p className="mt-1.5 text-[11px] text-ink-3">Unique within {groupLabel}, ignoring capitalization.</p>
        </>
      )}
    </form>
  );
}
