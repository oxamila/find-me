import Link from "next/link";
import { ArrowRight, Clock, Package, PackageCheck, Search } from "lucide-react";
import EmptyState from "@/components/empty-state";
import ItemCard from "@/components/item-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getCurrentUser } from "@/lib/auth";
import { getCounts, listItems } from "@/lib/data";

export default async function HomePage() {
  const user = await getCurrentUser();
  const counts = getCounts();
  const latest = listItems({ limit: 6 });

  const openPct = counts.total > 0 ? Math.round((counts.open / counts.total) * 100) : 0;
  const parts = counts.lost + counts.found + counts.open;
  const share = (value: number) => `${parts > 0 ? (value / parts) * 100 : 0}%`;

  const stats = [
    { icon: Package, value: counts.total, label: "Items on the board" },
    { icon: Search, value: counts.lost, label: "Lost reports" },
    { icon: PackageCheck, value: counts.found, label: "Found reports" },
    { icon: Clock, value: counts.open, label: "Still open" },
  ];

  return (
    <div className="space-y-8 pb-6">
      <section className="space-y-5 pt-6">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
            Lost something on campus?
          </h1>
          <p className="max-w-2xl leading-relaxed text-zinc-500">
            Found It is the shared board for lost and found items at Rajarata University.
            Report what you lost or found, search the board, and claim an item by answering
            the verification questions set by the owner.
          </p>
        </div>

        <form action="/items" method="get" className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-auto">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            />
            <Input
              name="q"
              aria-label="Search lost or found items"
              placeholder="Search lost or found items..."
              className="w-full pl-9 sm:w-72"
            />
          </div>
          <Button type="submit">Browse the board</Button>
          <Link
            href={user ? "/items/new" : "/register"}
            className={buttonVariants({ variant: "outline" })}
          >
            {user ? "Report an item" : "Create an account"}
          </Link>
        </form>
      </section>

      <Card className="flex flex-col gap-4 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            Live Campus Feed
          </span>

          <div className="flex flex-wrap items-center divide-x divide-zinc-200">
            {stats.map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex items-center gap-2 px-4 first:pl-0">
                <Icon aria-hidden="true" className="h-4 w-4 text-zinc-400" />
                <div>
                  <p className="text-lg font-semibold leading-none tabular-nums text-zinc-950">
                    {value}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex h-2 w-48 overflow-hidden rounded-full bg-zinc-100"
            role="img"
            aria-label={`${counts.lost} lost, ${counts.found} found, ${counts.open} open`}
          >
            <div className="h-full bg-rose-500" style={{ width: share(counts.lost) }} />
            <div className="h-full bg-emerald-500" style={{ width: share(counts.found) }} />
            <div className="h-full bg-zinc-900" style={{ width: share(counts.open) }} />
          </div>
          <span className="text-xs font-medium tabular-nums text-zinc-600">
            {openPct}% open
          </span>
        </div>
      </Card>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-zinc-950">
            Latest reports
          </h2>
          <Link href="/items" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            View all
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        {latest.length === 0 ? (
          <EmptyState
            title="No reports yet"
            hint="Be the first to report a lost or found item."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}

        <p className="mt-4 text-xs text-zinc-500">
          Showing the {latest.length} most recent reports.
        </p>
      </section>
    </div>
  );
}
