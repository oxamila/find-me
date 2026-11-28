import Link from "next/link";
import {
  createCategory,
  createLocation,
  deleteCategory,
  deleteLocation,
  deleteUser,
  setUserRole,
} from "@/lib/actions/admin";
import { resolveFlag } from "@/lib/actions/flags";
import ConfirmSubmit from "@/components/confirm-submit";
import NameForm from "@/components/name-form";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import {
  btnDanger,
  btnSecondary,
  card,
  input,
  muted,
  pageTitle,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import {
  countUsage,
  listCategories,
  listFlags,
  listLocations,
  listUsers,
} from "@/lib/data";

export const metadata = { title: "Admin" };

function str(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function confirmDelete(kind: string, name: string): string {
  return `Delete ${name}? This cannot be undone.`;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const admin = await requireAdmin();

  const categories = listCategories();
  const locations = listLocations();
  const users = listUsers();
  const flags = listFlags();
  const openFlags = flags.filter((flag) => flag.status === "open");
  const reviewedCount = flags.length - openFlags.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className={pageTitle}>Admin</h1>
        <p className={muted}>Review reports, and manage categories, locations and user accounts.</p>
      </div>

      <Notice notice={str(params.notice)} error={str(params.error)} />

      <section className={card}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-zinc-900">
            Reports ({openFlags.length})
          </h2>
          {reviewedCount > 0 && (
            <span className="text-xs text-zinc-400">{reviewedCount} already reviewed</span>
          )}
        </div>
        {openFlags.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">No open reports.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {openFlags.map((flag) => (
              <li key={flag.flagId} className="rounded-lg border border-zinc-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-900">
                    <Link href={`/items/${flag.itemId}`} className="hover:underline">
                      {flag.itemTitle}
                    </Link>
                  </p>
                  <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-600">
                    {flag.claimId ? `Claim by ${flag.claimantName}` : "Whole listing"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Reported by {flag.reporterName} · {flag.createdAt} UTC
                </p>
                <p className="mt-2 whitespace-pre-line text-sm text-zinc-700">
                  {flag.reason}
                </p>
                <form action={resolveFlag} className="mt-3">
                  <input type="hidden" name="flagId" value={flag.flagId} />
                  <SubmitButton className={btnSecondary} pendingText="Saving...">
                    Mark as reviewed
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <h2 className="text-base font-semibold text-zinc-900">Categories</h2>
        <div className="mt-3">
          <NameForm
            action={createCategory}
            fieldId="categoryName"
            labelText="New category"
            placeholder="e.g. Umbrella"
          />
        </div>
        <ul className="mt-4 divide-y divide-zinc-100">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center gap-3 py-2">
              <span className="text-sm text-zinc-900">{category.name}</span>
              <span className="text-xs text-zinc-400">
                {countUsage("categories", category.id)} item(s)
              </span>
              <span className="ml-auto">
                <ConfirmSubmit
                  action={deleteCategory}
                  name="categoryId"
                  value={category.id}
                  confirmText={confirmDelete("category", category.name)}
                  className={btnDanger}
                >
                  Delete
                </ConfirmSubmit>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-base font-semibold text-zinc-900">Locations</h2>
        <div className="mt-3">
          <NameForm
            action={createLocation}
            fieldId="locationName"
            labelText="New location"
            placeholder="e.g. Science Block"
          />
        </div>
        <ul className="mt-4 divide-y divide-zinc-100">
          {locations.map((location) => (
            <li key={location.id} className="flex items-center gap-3 py-2">
              <span className="text-sm text-zinc-900">{location.name}</span>
              <span className="text-xs text-zinc-400">
                {countUsage("locations", location.id)} item(s)
              </span>
              <span className="ml-auto">
                <ConfirmSubmit
                  action={deleteLocation}
                  name="locationId"
                  value={location.id}
                  confirmText={confirmDelete("location", location.name)}
                  className={btnDanger}
                >
                  Delete
                </ConfirmSubmit>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-base font-semibold text-zinc-900">Users</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 font-medium">Email</th>
                <th className="py-2 pr-3 font-medium">Items</th>
                <th className="py-2 pr-3 font-medium">Claims</th>
                <th className="py-2 pr-3 font-medium">Role</th>
                <th className="py-2 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((user) => (
                <tr key={user.userId}>
                  <td className="py-2 pr-3 text-zinc-900">{user.fullName}</td>
                  <td className="py-2 pr-3 text-zinc-600">{user.email}</td>
                  <td className="py-2 pr-3 text-zinc-600">{user.itemCount}</td>
                  <td className="py-2 pr-3 text-zinc-600">{user.claimCount}</td>
                  <td className="py-2 pr-3">
                    {user.userId === admin.userId ? (
                      <span className="text-sm text-zinc-600">{user.role}</span>
                    ) : (
                      <form action={setUserRole} className="flex items-center gap-2">
                        <input type="hidden" name="userId" value={user.userId} />
                        <label htmlFor={`role-${user.userId}`} className="sr-only">
                          Role for {user.fullName}
                        </label>
                        <select
                          id={`role-${user.userId}`}
                          name="role"
                          defaultValue={user.role}
                          className={`${input} mt-0 w-28 py-1`}
                        >
                          <option value="student">student</option>
                          <option value="staff">staff</option>
                          <option value="admin">admin</option>
                        </select>
                        <SubmitButton className={btnSecondary} pendingText="Saving...">
                          Save
                        </SubmitButton>
                      </form>
                    )}
                  </td>
                  <td className="py-2 text-right">
                    {user.userId !== admin.userId && (
                      <ConfirmSubmit
                        action={deleteUser}
                        name="userId"
                        value={user.userId}
                        confirmText={`Delete ${user.fullName}? Only accounts without items or claims can be removed.`}
                        className={btnDanger}
                      >
                        Delete
                      </ConfirmSubmit>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          Accounts that still have reported items or claims cannot be deleted. The last admin
          account cannot be removed or demoted.
        </p>
      </section>
    </div>
  );
}
