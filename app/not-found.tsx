import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search, SearchX } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = {
  title: "Page not found",
};

// Renders for both notFound() calls and URLs that match no route.
export default function NotFound() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-zinc-300 bg-white shadow-xs">
        <SearchX aria-hidden="true" className="h-6 w-6 text-zinc-400" />
      </div>

      <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-zinc-400">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
        This page went missing
      </h1>
      <p className="mt-3 max-w-md leading-relaxed text-zinc-500">
        Nothing is posted at this address. It may have been claimed, renamed or
        never existed at all. Search the board to see whether what you are after
        has already been reported.
      </p>

      <form
        action="/items"
        method="get"
        className="mt-7 flex flex-wrap items-center justify-center gap-3"
      >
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
        <Button type="submit">Search the board</Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Link href="/items" className={buttonVariants({ variant: "outline" })}>
          Browse all items
          <ArrowRight aria-hidden="true" />
        </Link>
        <Link href="/" className={buttonVariants({ variant: "ghost" })}>
          Back home
        </Link>
      </div>
    </div>
  );
}
