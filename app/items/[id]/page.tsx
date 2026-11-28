import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { decideClaim } from "@/lib/actions/claims";
import { changeItemStatus, deleteItem } from "@/lib/actions/items";
import { ClaimBadge, StatusBadge, TypeBadge } from "@/components/badges";
import ClaimForm from "@/components/claim-form";
import ConfirmSubmit from "@/components/confirm-submit";
import ItemCard from "@/components/item-card";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { btnDanger, btnPrimary, btnSecondary, card, muted, pageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { findMatches, getClaimsForItem, getItem, getPhotos, getStatusLog } from "@/lib/data";
import { photoUrl } from "@/lib/photos";

function str(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function readId(value: string): number | null {
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const itemId = readId(id);
  const item = itemId ? getItem(itemId) : null;
  return { title: item ? item.title : "Item not found" };
}

export default async function ItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const itemId = readId(id);
  const item = itemId ? getItem(itemId) : null;
  if (!item) notFound();

  const user = await getCurrentUser();
  const canManage = Boolean(
    user && (user.role === "admin" || user.userId === item.reporterId),
  );

  const history = getStatusLog(item.id);
  const claims = getClaimsForItem(item.id);
  const matches = findMatches(item);
  const photos = getPhotos(item.id);
  const myClaim = user ? claims.find((claim) => claim.claimantId === user.userId) : undefined;
  const myPendingClaim = myClaim && myClaim.claimStatus === "pending";

  return (
    <div className="space-y-6">
      <Notice notice={str(sp.notice)} error={str(sp.error)} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={pageTitle}>{item.title}</h1>
            <TypeBadge type={item.reportType} />
            <StatusBadge status={item.status} />
          </div>
          <p className={muted}>
            {item.dateReported} · reported by {item.reporterName}
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Link href={`/items/${item.id}/edit`} className={btnSecondary}>
              Edit
            </Link>
            <ConfirmSubmit
              action={deleteItem}
              name="itemId"
              value={item.id}
              confirmText="Delete this report? Claims and history will be removed too."
              className={btnDanger}
            >
              Delete
            </ConfirmSubmit>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="text-base font-semibold text-neutral-900">Details</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-neutral-500">Category</dt>
                <dd className="font-medium text-neutral-900">{item.categoryName}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Location</dt>
                <dd className="font-medium text-neutral-900">{item.locationName}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Colour</dt>
                <dd className="font-medium text-neutral-900">{item.color}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Date reported</dt>
                <dd className="font-medium text-neutral-900">{item.dateReported}</dd>
              </div>
            </dl>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-neutral-700">
              {item.description}
            </p>
          </section>

          {photos.length > 0 && (
            <section className={card}>
              <h2 className="text-base font-semibold text-neutral-900">
                Photos ({photos.length})
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo) => (
                  <a
                    key={photo.imageId}
                    href={photoUrl(item.id, photo.fileName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <Image
                      src={photoUrl(item.id, photo.fileName)}
                      alt={item.title}
                      width={600}
                      height={400}
                      className="h-40 w-full rounded-lg border border-neutral-200 object-cover"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}

          <section className={card}>
            <h2 className="text-base font-semibold text-neutral-900">Status</h2>
            {canManage ? (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.status !== "returned" && (
                    <form action={changeItemStatus}>
                      <input type="hidden" name="itemId" value={item.id} />
                      <input type="hidden" name="status" value="returned" />
                      <SubmitButton className={btnSecondary} pendingText="Updating...">
                        Mark as returned
                      </SubmitButton>
                    </form>
                  )}
                  {item.status !== "open" && (
                    <form action={changeItemStatus}>
                      <input type="hidden" name="itemId" value={item.id} />
                      <input type="hidden" name="status" value="open" />
                      <SubmitButton className={btnSecondary} pendingText="Updating...">
                        Reopen
                      </SubmitButton>
                    </form>
                  )}
                </div>
                <p className="mt-3 text-xs text-neutral-500">
                  Every change is written to the status history below.
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-neutral-500">
                Only the person who reported this item, or an admin, can change its status.
              </p>
            )}
          </section>

          <section className={card}>
            <h2 className="text-base font-semibold text-neutral-900">Status history</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-500">No changes recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {history.map((entry) => (
                  <li key={entry.logId} className="flex items-center gap-3 text-sm">
                    <span className="text-neutral-400">•</span>
                    {entry.oldStatus ? (
                      <span className="text-neutral-500">
                        {entry.oldStatus} → {entry.newStatus}
                      </span>
                    ) : (
                      <span className="text-neutral-500">created as {entry.newStatus}</span>
                    )}
                    <time className="ml-auto text-xs text-neutral-400">
                      {entry.changedAt} UTC
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {canManage && claims.length > 0 && (
            <section className={card}>
              <h2 className="text-base font-semibold text-neutral-900">
                Claims ({claims.length})
              </h2>
              <ul className="mt-3 space-y-4">
                {claims.map((claim) => (
                  <li key={claim.claimId} className="rounded-lg border border-neutral-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-neutral-900">
                        {claim.claimantName}
                      </p>
                      <ClaimBadge status={claim.claimStatus} />
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-neutral-700">
                      {claim.proofAnswer}
                    </p>
                    <p className="mt-2 text-xs text-neutral-400">{claim.claimDate} UTC</p>

                    {claim.claimStatus === "pending" && (
                      <div className="mt-3 flex gap-2">
                        <form action={decideClaim}>
                          <input type="hidden" name="claimId" value={claim.claimId} />
                          <input type="hidden" name="decision" value="approved" />
                          <SubmitButton className={btnPrimary} pendingText="Saving...">
                            Approve
                          </SubmitButton>
                        </form>
                        <form action={decideClaim}>
                          <input type="hidden" name="claimId" value={claim.claimId} />
                          <input type="hidden" name="decision" value="rejected" />
                          <SubmitButton className={btnSecondary} pendingText="Saving...">
                            Reject
                          </SubmitButton>
                        </form>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!canManage && myClaim && (
            <section className={card}>
              <h2 className="text-base font-semibold text-neutral-900">Your claim</h2>
              <div className="mt-2 flex items-center gap-2">
                <ClaimBadge status={myClaim.claimStatus} />
                <span className="text-xs text-neutral-400">{myClaim.claimDate} UTC</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-neutral-700">
                {myClaim.proofAnswer}
              </p>
              {myPendingClaim && (
                <p className="mt-2 text-xs text-neutral-500">
                  Waiting for the owner or an admin to decide.
                </p>
              )}
            </section>
          )}

          {!canManage && user && item.status === "open" && !myPendingClaim && (
            <ClaimForm itemId={item.id} />
          )}

          {!user && item.status === "open" && (
            <section className={card}>
              <p className="text-sm text-neutral-600">
                Found this item? Sign in to send a claim to the owner.
              </p>
              <Link href="/login" className={`${btnSecondary} mt-3`}>
                Sign in
              </Link>
            </section>
          )}
        </div>
      </div>

      {matches.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Possible matches</h2>
            <p className={muted}>
              {item.reportType === "lost"
                ? "Found reports in the same category with a matching colour or place."
                : "Lost reports in the same category with a matching colour or place."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {matches.map((match) => (
              <ItemCard key={match.id} item={match} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
