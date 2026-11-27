import Link from "next/link";
import { logout } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { btnPrimary, btnSecondary } from "@/components/ui";
import SubmitButton from "@/components/submit-button";

const linkClass = "text-sm text-neutral-600 hover:text-neutral-900";

export default async function Nav() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight text-neutral-900">
          find-me
        </Link>

        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/items" className={linkClass}>
            Browse items
          </Link>
          {user && (
            <Link href="/my" className={linkClass}>
              My activity
            </Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className={linkClass}>
              Admin
            </Link>
          )}
        </nav>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-neutral-500">{user.fullName}</span>
              <Link href="/items/new" className={btnPrimary}>
                Report item
              </Link>
              <form action={logout}>
                <SubmitButton className={btnSecondary} pendingText="Signing out...">
                  Sign out
                </SubmitButton>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={btnSecondary}>
                Sign in
              </Link>
              <Link href="/register" className={btnPrimary}>
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
