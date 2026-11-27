import Link from "next/link";
import { btnPrimary, btnSecondary, input, label, select } from "@/components/ui";

export type FilterValues = {
  q?: string;
  categoryId?: string | null;
  locationId?: string | null;
  reportType?: string | null;
  status?: string | null;
};

export default function ItemFilters({
  categories,
  locations,
  values,
}: {
  categories: { id: number; name: string }[];
  locations: { id: number; name: string }[];
  values: FilterValues;
}) {
  const active =
    Boolean(values.q) ||
    Boolean(values.categoryId) ||
    Boolean(values.locationId) ||
    Boolean(values.reportType) ||
    Boolean(values.status);

  return (
    <form
      method="get"
      action="/items"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm"
    >
      <div className="min-w-10 grow">
        <label htmlFor="q" className={label}>
          Keyword
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={values.q ?? ""}
          placeholder="title, description or colour"
          className={input}
        />
      </div>

      <div className="min-w-36">
        <label htmlFor="categoryId" className={label}>
          Category
        </label>
        <select id="categoryId" name="categoryId" defaultValue={values.categoryId ?? ""} className={select}>
          <option value="">All</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-36">
        <label htmlFor="locationId" className={label}>
          Location
        </label>
        <select id="locationId" name="locationId" defaultValue={values.locationId ?? ""} className={select}>
          <option value="">All</option>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-28">
        <label htmlFor="reportType" className={label}>
          Type
        </label>
        <select id="reportType" name="reportType" defaultValue={values.reportType ?? ""} className={select}>
          <option value="">All</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
      </div>

      <div className="min-w-28">
        <label htmlFor="status" className={label}>
          Status
        </label>
        <select id="status" name="status" defaultValue={values.status ?? ""} className={select}>
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="claimed">Claimed</option>
          <option value="returned">Returned</option>
        </select>
      </div>

      <div className="flex gap-2">
        <button type="submit" className={btnPrimary}>
          Apply
        </button>
        {active && (
          <Link href="/items" className={btnSecondary}>
            Clear
          </Link>
        )}
      </div>
    </form>
  );
}
