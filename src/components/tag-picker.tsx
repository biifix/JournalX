import type { Tag } from "@/lib/types";

const input = "w-full rounded border border-neutral-400 bg-transparent px-3 py-2 text-sm";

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
      <legend className="mb-1 text-sm font-medium">{title}</legend>
      {mine.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {mine.map((t) => (
            <label
              key={t.id}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-400 px-3 py-1 text-sm has-[:checked]:bg-neutral-900 has-[:checked]:text-white dark:has-[:checked]:bg-white dark:has-[:checked]:text-black"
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
      <input
        name={`new_${kind}`}
        placeholder={`New ${kind}s, comma-separated`}
        className={input}
      />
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
