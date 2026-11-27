import {
  createCategory,
  createLocation,
  deleteCategory,
  deleteLocation,
  deleteUser,
  setUserRole,
} from "@/lib/actions/admin";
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
import { countUsage, listCategories, listLocations, listUsers } from "@/lib/data";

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className={pageTitle}>Admin</h1>
        <p className={muted}>Manage categories, locations and user accounts.</p>
      </div>

      <Notice notice={str(params.notice)} error={str(params.error)} />

      <section className={card}>
        <h2 className="text-base font-semibold text-neutral-900">Categories</h2>
        <div className="mt-3">
          <NameForm
            action={createCategory}
            fieldId="categoryName"
            labelText="New category"
            placeholder="e.g. Umbrella"
          />
        </div>
        <ul className="mt-4 divide-y divide-neutral-100">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center gap-3 py-2">
              <span className="text-sm text-neutral-900">{category.name}</span>
              <span className="text-xs text-neutral-400">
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
        <h2 className="text-base font-semibold text-neutral-900">Locations</h2>
        <div className="mt-3">
          <NameForm
            action={createLocation}
            fieldId="locationName"
            labelText="New location"
            placeholder="e.g. Science Block"
          />
        </div>
        <ul className="mt-4 divide-y divide-neutral-100">
          {locations.map((location) => (
            <li key={location.id} className="flex items-center gap-3 py-2">
              <span className="text-sm text-neutral-900">{location.name}</span>
              <span className="text-xs text-neutral-400">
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
        <h2 className="text-base font-semibold text-neutral-900">Users</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs text-neutral-500">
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
            <tbody className="divide-y divide-neutral-100">
              {users.map((user) => (
                <tr key={user.userId}>
                  <td className="py-2 pr-3 text-neutral-900">{user.fullName}</td>
                  <td className="py-2 pr-3 text-neutral-600">{user.email}</td>
                  <td className="py-2 pr-3 text-neutral-600">{user.itemCount}</td>
                  <td className="py-2 pr-3 text-neutral-600">{user.claimCount}</td>
                  <td className="py-2 pr-3">
                    {user.userId === admin.userId ? (
                      <span className="text-sm text-neutral-600">{user.role}</span>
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
        <p className="mt-3 text-xs text-neutral-500">
          Accounts that still have reported items or claims cannot be deleted. The last admin
          account cannot be removed or demoted.
        </p>
      </section>
    </div>
  );
}
