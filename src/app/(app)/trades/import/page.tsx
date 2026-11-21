import { PageHeader } from "@/components/ui";
import { ImportForm } from "./import-form";

export const metadata = { title: "Import trades · JournalX" };

export default function ImportPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/trades", label: "Trades" }, { label: "Import" }]}
        title="Import trades"
        subtitle="Bring in fills from your broker. You review everything before it is saved."
      />
      <ImportForm />
    </>
  );
}
