"use client";

import { useRef, useState } from "react";
import { IMAGE_EXT, IMAGE_TYPES, MAX_IMAGES, imageProblem } from "@/lib/image-upload";
import { createClient } from "@/lib/supabase/client";

export type ImageKind = "pro" | "con" | "chart";
export type DailyImageKind = "bias" | "recap";

export interface TradeImage {
  id: string;
  path: string;
  /** Short-lived signed URL; the bucket is private. */
  url: string;
}

/**
 * Screenshots for one part of a trade review or a daily bias entry. Files go straight from the browser to the private storage bucket
 * (so they skip the server-action size limit), and are saved the moment they upload; no need to press Save review.
 * Add by clicking, dragging files in, or pasting a screenshot while the box is focused.
 */
export function TradeImageUploader({
  table,
  folder,
  owner,
  kind,
  label,
  initial,
}: {
  /** Which table records the files. */
  table: "trade_images" | "daily_images";
  /** Storage folder, starting with the user id: `<user>/<trade>` or `<user>/daily/<date>`. */
  folder: string;
  /** The columns that tie a row to its trade or day, e.g. `{ trade_id }` or `{ note_date }`. */
  owner: Record<string, string>;
  kind: ImageKind | DailyImageKind;
  label: string;
  initial: TradeImage[];
}) {
  const [images, setImages] = useState(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function add(files: File[]) {
    setError(null);
    const room = MAX_IMAGES - images.length;
    const picked = files.slice(0, Math.max(room, 0));
    if (files.length > picked.length) setError(`You can attach up to ${MAX_IMAGES} images here.`);
    const supabase = createClient();
    for (const file of picked) {
      const problem = imageProblem(file);
      if (problem) {
        setError(problem);
        continue;
      }
      setBusy((n) => n + 1);
      const path = `${folder}/${crypto.randomUUID()}.${IMAGE_EXT[file.type]}`;
      try {
        const up = await supabase.storage.from("trade-images").upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
        const row = await supabase
          .from(table)
          .insert({ ...owner, kind, path })
          .select("id")
          .single();
        if (row.error) {
          await supabase.storage.from("trade-images").remove([path]);
          throw row.error;
        }
        const signed = await supabase.storage.from("trade-images").createSignedUrl(path, 3600);
        if (signed.error) throw signed.error;
        setImages((list) => [...list, { id: row.data.id, path, url: signed.data.signedUrl }]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed.");
      } finally {
        setBusy((n) => n - 1);
      }
    }
  }

  async function remove(img: TradeImage) {
    if (!window.confirm("Remove this image?")) return;
    setError(null);
    const supabase = createClient();
    const row = await supabase.from(table).delete().eq("id", img.id);
    if (row.error) return setError(row.error.message);
    await supabase.storage.from("trade-images").remove([img.path]);
    setImages((list) => list.filter((i) => i.id !== img.id));
  }

  return (
    <div className="flex flex-col gap-2">
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images.map((img) => (
            <li key={img.id} className="group relative overflow-hidden rounded-[7px] border border-line bg-surface-2">
              <a href={img.url} target="_blank" rel="noreferrer" aria-label={`Open ${label} image full size`}>
                {/* Signed storage URL, so next/image isn't useful here. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={`${label} screenshot`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              </a>
              <button
                type="button"
                onClick={() => remove(img)}
                aria-label={`Remove ${label} image`}
                className="absolute right-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[13px] leading-none text-white hover:bg-black focus-visible:outline-accent"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {images.length < MAX_IMAGES && (
        <div
          tabIndex={0}
          role="group"
          aria-label={`Add ${label} images`}
          onPaste={(e) => {
            const files = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
            if (files.length) {
              e.preventDefault();
              void add(files);
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void add([...e.dataTransfer.files]);
          }}
          className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[7px] border border-dashed px-3 py-2.5 text-[12px] text-ink-3 focus-visible:outline-accent ${
            over ? "border-accent bg-accent-soft" : "border-line"
          }`}
        >
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="rounded-[6px] border border-line px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:bg-surface-2"
          >
            {busy ? "Uploading…" : "Add images"}
          </button>
          <span>or drop / paste a screenshot here · PNG, JPEG, WebP, GIF · 10 MB max</span>
          <input
            ref={input}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            multiple
            hidden
            onChange={(e) => {
              void add([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-[12px] text-neg">
          {error}
        </p>
      )}
    </div>
  );
}
