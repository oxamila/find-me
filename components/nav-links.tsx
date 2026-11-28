"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string };

// Highlighted while the visitor is inside that section of the app.
export default function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-wrap items-center gap-x-1">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-2 py-1 text-sm font-medium transition-colors ${
              active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-950"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
