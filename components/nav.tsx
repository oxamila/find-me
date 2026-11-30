import Link from "next/link";
import { Plus } from "lucide-react";
import NavLinks from "@/components/nav-links";
import SubmitButton from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { logout } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export default async function Nav() {
  const user = await getCurrentUser();

  const links = [{ href: "/items", label: "Browse items" }];
  if (user) links.push({ href: "/my", label: "My activity" });
  if (user?.role === "admin") links.push({ href: "/admin", label: "Admin" });

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex min-h-14 w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 21s-7-5.4-7-11a7 7 0 1 1 14 0c0 5.6-7 11-7 11Z" />
              <circle cx="12" cy="10" r="2.4" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-zinc-950">
            Found It
          </span>
        </Link>

        <NavLinks links={links} />

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden items-center gap-2 sm:flex">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-medium uppercase text-white"
                >
                  {user.fullName.trim().charAt(0)}
                </span>
                <span className="text-xs font-medium uppercase text-zinc-600">
                  {user.fullName}
                </span>
              </span>

              <Link href="/items/new" className={buttonVariants({ size: "sm" })}>
                <Plus aria-hidden="true" />
                Report item
              </Link>

              <form action={logout}>
                <SubmitButton
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  pendingText="Signing out..."
                >
                  Sign out
                </SubmitButton>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Sign in
              </Link>
              <Link href="/register" className={buttonVariants({ size: "sm" })}>
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
