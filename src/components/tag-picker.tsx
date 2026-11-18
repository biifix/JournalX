import { fieldClass } from "@/components/ui";
import type { Tag } from "@/lib/types";

function Group({
  title,
  kind,
  tags,
  selected,
}: {
  title: string;
  kind: "setup" | "mistake";
  tags: Tag[];
  selected: Set<string>;
}) {
  const mine = tags.filter((t) => t.kind === kind);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[13px] font-medium text-ink-2">{title}</legend>
      {mine.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {mine.map((t) => (
            <label
              key={t.id}
              className="flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-line bg-field px-3 py-1.5 text-[12px] text-ink-2 has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:font-medium has-[:checked]:text-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
            >
              <input
                type="checkbox"
                name="tag_id"
                value={t.id}
                defaultChecked={selected.has(t.id)}
                className="sr-only"
              />
              {t.name}
            </label>
          ))}
        </div>
      )}
      <input name={`new_${kind}`} placeholder={`New ${kind}s, comma-separated`} className={fieldClass} />
    </fieldset>
  );
}

/** Uncontrolled tag picker: checkboxes `tag_id` plus `new_setup` / `new_mistake` text inputs. */
export function TagPicker({
  tags,
  selectedIds = [],
}: {
  tags: Tag[];
  selectedIds?: string[];
}) {
  const selected = new Set(selectedIds);
  return (
    <div className="flex flex-col gap-4">
      <Group title="Setups" kind="setup" tags={tags} selected={selected} />
      <Group title="Mistakes" kind="mistake" tags={tags} selected={selected} />
    </div>
  );
}
