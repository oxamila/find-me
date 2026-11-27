import ItemForm from "@/components/item-form";
import { requireUser } from "@/lib/auth";
import { listCategories, listLocations } from "@/lib/data";
import { todayISO } from "@/lib/date";
import { createItem } from "@/lib/actions/items";
import { pageTitle } from "@/components/ui";

export const metadata = { title: "Report an item" };

export default async function NewItemPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="space-y-1">
        <h1 className={pageTitle}>Report an item</h1>
        <p className="text-sm text-neutral-500">
          Fill in as much detail as you can, it helps people recognise the item.
        </p>
      </div>

      <ItemForm
        action={createItem}
        categories={listCategories()}
        locations={listLocations()}
        submitLabel="Save report"
        today={todayISO()}
      />
    </div>
  );
}
