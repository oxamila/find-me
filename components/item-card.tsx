"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { StatusBadge, TypeBadge } from "@/components/badges";
import { btnPrimary, muted } from "@/components/ui";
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
  const claims =
    item.claimCount === 0
      ? "No claims yet"
      : `${item.claimCount} claim${item.claimCount === 1 ? "" : "s"} submitted`;

  return (
    <>
      <article className="group overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition-colors hover:border-neutral-300">
        <button
          type="button"
          onClick={open}
          className="block w-full cursor-pointer p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600"
        >
          {cover && (
            <Image
              src={photoUrl(item.id, cover.fileName)}
              alt={item.title}
              width={600}
              height={216}
              className="mb-3 h-36 w-full rounded-lg border border-neutral-100 object-cover"
            />
          )}

          <div className="flex items-start justify-between gap-3">
            <h3 className="font-medium text-neutral-900 group-hover:text-blue-700">
              {item.title}
            </h3>
            <div className="flex shrink-0 gap-2">
              <TypeBadge type={item.reportType} />
              <StatusBadge status={item.status} />
            </div>
          </div>

          <p className="mt-1 text-sm text-neutral-500">
            {item.categoryName} · {item.locationName} · {item.color}
          </p>

          <p className="mt-2 text-xs text-neutral-400">
            {item.dateReported} · reported by {item.reporterName}
          </p>
        </button>
      </article>

      <dialog
        ref={dialog}
        onClick={closeOnBackdrop}
        aria-label={`${item.title} details`}
        className="m-auto w-[min(92vw,40rem)] overflow-visible rounded-xl border border-neutral-200 bg-white p-0 shadow-xl backdrop:bg-black/50"
      >
        <div className="max-h-[88vh] space-y-4 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-base font-semibold uppercase text-blue-700"
              >
                {item.reporterName.trim().charAt(0)}
              </span>
              <div>
                <p className="text-sm font-medium text-neutral-900">
                  {item.reporterName}
                </p>
                <p className="text-xs text-neutral-400">
                  reported on {item.dateReported}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close details"
              className="rounded-lg px-2 text-xl leading-none text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              ×
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-neutral-900">{item.title}</h2>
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
                    className={`w-full rounded-lg border border-neutral-200 object-cover ${
                      item.photos.length === 1 ? "h-64" : "h-32 sm:h-36"
                    }`}
                  />
                </a>
              ))}
            </div>
          )}

          <p className={muted}>
            {item.categoryName} · {item.locationName} · {item.color}
          </p>

          <p className="whitespace-pre-line text-sm leading-6 text-neutral-700">
            {item.description}
          </p>

          <p className="text-xs text-neutral-400">{claims}</p>

          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/items/${item.id}`}
                className={btnPrimary}
                onClick={close}
              >
                Open full report
              </Link>
              <button
                type="button"
                onClick={close}
                className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-neutral-400">
              Open the full report to send a claim or read the status history.
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
