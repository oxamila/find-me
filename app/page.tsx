import Link from "next/link";
import EmptyState from "@/components/empty-state";
import ItemCard from "@/components/item-card";
import { btnPrimary, btnSecondary, muted, pageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getCounts, listItems } from "@/lib/data";

export default async function HomePage() {
  const user = await getCurrentUser();
  const counts = getCounts();
  const latest = listItems({ limit: 6 });

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className={`${pageTitle} text-3xl`}>Lost something on campus?</h1>
        <p className="max-w-2xl text-neutral-600">
          find-me is the shared board for lost and found items at Rajarata University.
          Report what you lost or found, search the board, and claim an item by answering
          a verification question.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/items" className={btnPrimary}>
            Browse the board
          </Link>
          {user ? (
            <Link href="/items/new" className={btnSecondary}>
              Report an item
            </Link>
          ) : (
            <Link href="/register" className={btnSecondary}>
              Create an account
            </Link>
          )}
        </div>
      </section>

      <section aria-label="Board summary" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Items on the board", value: counts.total },
          { label: "Lost reports", value: counts.lost },
          { label: "Found reports", value: counts.found },
          { label: "Still open", value: counts.open },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
            <p className="text-2xl font-semibold text-neutral-900">{stat.value}</p>
            <p className="mt-1 text-xs text-neutral-500">{stat.label}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900">Latest reports</h2>
          <Link href="/items" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            View all
          </Link>
        </div>

        {latest.length === 0 ? (
          <EmptyState
            title="No reports yet"
            hint="Be the first to report a lost or found item."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}

        <p className={muted}>Showing the {latest.length} most recent reports.</p>
      </section>
    </div>
  );
}
