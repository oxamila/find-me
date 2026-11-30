"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { StatusBadge, TypeBadge } from "@/components/badges";
import { Button, buttonVariants } from "@/components/ui/button";
import { muted } from "@/components/ui";
import type { ItemSummary } from "@/lib/data";
import { photoUrl } from "@/lib/photos";

// The whole card opens a full post-style view of the item; the report page
// still holds claiming, the status history and editing.
export default function ItemCard({ item }: { item: ItemSummary }) {
  const dialog = useRef<HTMLDialogElement>(null);

  const open = () => dialog.current?.showModal();
  const close = () => dialog.current?.close();
  const closeOnBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialog.current) close();
  };

  const cover = item.photos[0];
  const categoryLabel =
    item.categoryName === "Other" && item.otherType
      ? item.otherType
      : item.categoryName;
  const claims =
    item.claimCount === 0
      ? "No claims yet"
      : `${item.claimCount} claim${item.claimCount === 1 ? "" : "s"} submitted`;

  return (
    <>
      <article className="group overflow-hidden rounded-xl border border-zinc-200/80 bg-white transition-all hover:border-zinc-300 hover:shadow-sm">
        <button
          type="button"
          onClick={open}
          className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-900"
        >
          {cover && (
            <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
              <Image
                src={photoUrl(item.id, cover.fileName)}
                alt={item.title}
                width={640}
                height={400}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium capitalize text-zinc-900 transition-colors group-hover:text-zinc-600">
                {item.title}
              </h3>
              <div className="flex shrink-0 gap-1.5">
                <TypeBadge type={item.reportType} />
                <StatusBadge status={item.status} />
              </div>
            </div>

            <p className="text-xs text-zinc-500">
              {categoryLabel} · {item.locationName} · {item.color}
            </p>

            <p className="border-t border-zinc-100 pt-2.5 text-xs text-zinc-400">
              {item.dateReported}
              {item.timeReported ? ` at ${item.timeReported}` : ""} · reported by{" "}
              {item.reporterName}
            </p>
          </div>
        </button>
      </article>

      <dialog
        ref={dialog}
        onClick={closeOnBackdrop}
        aria-label={`${item.title} details`}
        className="m-auto w-[min(92vw,40rem)] overflow-visible rounded-xl border border-zinc-200/80 bg-white p-0 shadow-xl backdrop:bg-zinc-950/50"
      >
        <div className="max-h-[88vh] space-y-4 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-base font-semibold uppercase text-white"
              >
                {item.reporterName.trim().charAt(0)}
              </span>
              <div>
                <p className="text-sm font-medium text-zinc-900">{item.reporterName}</p>
                <p className="text-xs text-zinc-400">
                  reported on {item.dateReported}
                  {item.timeReported ? ` at ${item.timeReported}` : ""}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={close}
              aria-label="Close details"
              className="h-8 w-8 px-0 text-base"
            >
              ×
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold capitalize tracking-tight text-zinc-950">
              {item.title}
            </h2>
            <TypeBadge type={item.reportType} />
            <StatusBadge status={item.status} />
          </div>

          {item.photos.length > 0 && (
            <div
              className={
                item.photos.length === 1 ? "" : "grid grid-cols-2 gap-2 sm:grid-cols-3"
              }
            >
              {item.photos.map((photo) => (
                <a
                  key={photo.imageId}
                  href={photoUrl(item.id, photo.fileName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                  title="Open the full photo"
                >
                  <Image
                    src={photoUrl(item.id, photo.fileName)}
                    alt={item.title}
                    width={600}
                    height={400}
                    className={`w-full rounded-lg border border-zinc-200/80 object-cover ${
                      item.photos.length === 1 ? "h-64" : "h-32 sm:h-36"
                    }`}
                  />
                </a>
              ))}
            </div>
          )}

          <p className={muted}>
            {categoryLabel} · {item.locationName} · {item.color}
          </p>

          <p className="whitespace-pre-line text-sm leading-6 text-zinc-700">
            {item.description}
          </p>

          <p className="text-xs text-zinc-400">{claims}</p>

          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/items/${item.id}`}
                className={buttonVariants()}
                onClick={close}
              >
                Open full report
              </Link>
              <Button variant="outline" type="button" onClick={close}>
                Close
              </Button>
            </div>
            <p className="text-xs text-zinc-400">
              Open the full report to send a claim or read the status history.
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
