import Link from "next/link";
import { ClaimBadge, StatusBadge, TypeBadge } from "@/components/badges";
import EmptyState from "@/components/empty-state";
import ItemCard from "@/components/item-card";
import Notice from "@/components/notice";
import { card, muted, pageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listItems, listMyClaims } from "@/lib/data";

export const metadata = { title: "My activity" };

function str(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function MyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser();

  const myItems = listItems({ reporterId: user.userId });
  const myClaims = listMyClaims(user.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className={pageTitle}>My activity</h1>
        <p className={muted}>
          Signed in as {user.fullName} ({user.role})
        </p>
      </div>

      <Notice notice={str(params.notice)} error={str(params.error)} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900">Items I reported</h2>
        {myItems.length === 0 ? (
          <EmptyState
            title="You have not reported anything yet"
            hint="Report a lost item, or an item you found on campus."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {myItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900">Claims I made</h2>
        {myClaims.length === 0 ? (
          <EmptyState
            title="No claims yet"
            hint="When you spot something you own, send a claim with a proof answer."
          />
        ) : (
          <ul className="space-y-3">
            {myClaims.map((claim) => (
              <li key={claim.claimId} className={`${card} flex flex-wrap items-center gap-3`}>
                <Link
                  href={`/items/${claim.itemId}`}
                  className="font-medium text-neutral-900 hover:text-blue-700"
                >
                  {claim.title}
                </Link>
                <TypeBadge type={claim.reportType} />
                <StatusBadge status={claim.itemStatus} />
                <ClaimBadge status={claim.claimStatus} />
                <span className="ml-auto text-xs text-neutral-400">{claim.claimDate} UTC</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
