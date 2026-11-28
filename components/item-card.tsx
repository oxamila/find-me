import Image from "next/image";
import Link from "next/link";
import { StatusBadge, TypeBadge } from "@/components/badges";
import type { ItemSummary } from "@/lib/data";
import { photoUrl } from "@/lib/photos";

export default function ItemCard({ item }: { item: ItemSummary }) {
  return (
    <article className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm transition-colors hover:border-neutral-300">
      {item.photo && (
        <Image
          src={photoUrl(item.id, item.photo.fileName)}
          alt={item.title}
          width={600}
          height={216}
          className="mb-3 h-36 w-full rounded-lg border border-neutral-100 object-cover"
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <h3 className="font-medium text-neutral-900">
          <Link href={`/items/${item.id}`} className="hover:text-blue-700">
            {item.title}
          </Link>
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
    </article>
  );
}
