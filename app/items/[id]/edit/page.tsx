import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateItem } from "@/lib/actions/items";
import ItemForm, { type ItemValues } from "@/components/item-form";
import { btnSecondary, muted, pageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getItem, getPhotos, listCategories, listLocations } from "@/lib/data";
import { todayISO } from "@/lib/date";

export const metadata = { title: "Edit item" };

function readId(value: string): number | null {
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
}

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const itemId = readId(id);
  const item = itemId ? getItem(itemId) : null;
  if (!item) notFound();

  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin" && user.userId !== item.reporterId) {
    redirect(`/items/${item.id}?error=Only the person who reported this item can edit it`);
  }

  const initial: ItemValues = {
    title: item.title,
    description: item.description,
    color: item.color,
    reportType: item.reportType,
    dateReported: item.dateReported,
    categoryId: String(item.categoryId),
    locationId: String(item.locationId),
    verificationQuestion: item.verificationQuestion ?? "",
    expectedAnswer: item.expectedAnswer ?? "",
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="space-y-1">
        <h1 className={pageTitle}>Edit report</h1>
        <p className={muted}>{item.title}</p>
      </div>

      <ItemForm
        action={updateItem}
        categories={listCategories()}
        locations={listLocations()}
        submitLabel="Save changes"
        initial={initial}
        today={todayISO()}
        itemId={item.id}
        photos={getPhotos(item.id)}
      />

      <Link href={`/items/${item.id}`} className={`${btnSecondary} mt-2`}>
        Back to item
      </Link>
    </div>
  );
}
