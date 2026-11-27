import Link from "next/link";
import EmptyState from "@/components/empty-state";
import ItemCard from "@/components/item-card";
import ItemFilters from "@/components/item-filters";
import Notice from "@/components/notice";
import { btnPrimary, muted, pageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { listCategories, listItems, listLocations } from "@/lib/data";
import type { ItemStatus, ReportType } from "@/lib/types";

export const metadata = { title: "Browse items" };

function str(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function positiveInt(value: string): number | null {
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
}

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();

  const q = str(params.q).trim().slice(0, 80);
  const categoryId = positiveInt(str(params.categoryId));
  const locationId = positiveInt(str(params.locationId));

  const rawType = str(params.reportType);
  const rawStatus = str(params.status);
  const reportType = (["lost", "found"].includes(rawType) ? rawType : null) as ReportType | null;
  const status = (["open", "claimed", "returned"].includes(rawStatus)
    ? rawStatus
    : null) as ItemStatus | null;

  const items = listItems({ q, categoryId, locationId, reportType, status });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={pageTitle}>Browse items</h1>
          <p className={muted}>
            {items.length} report{items.length === 1 ? "" : "s"} found
          </p>
        </div>
        {user && (
          <Link href="/items/new" className={btnPrimary}>
            Report item
          </Link>
        )}
      </div>

      <Notice notice={str(params.notice)} error={str(params.error)} />

      <ItemFilters
        categories={listCategories()}
        locations={listLocations()}
        values={{
          q,
          categoryId: str(params.categoryId),
          locationId: str(params.locationId),
          reportType,
          status,
        }}
      />

      {items.length === 0 ? (
        <EmptyState
          title="No items match these filters"
          hint="Try a different keyword, or clear the filters to see the whole board."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
