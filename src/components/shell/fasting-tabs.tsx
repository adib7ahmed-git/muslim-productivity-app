"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [{ href: "/fasting", label: "Calendar" }, { href: "/ramadan", label: "Ramadan" }];

/** On phones, where the tab bar has one place for both fasting screens. */
export function FastingTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Fasting" className="mb-6 grid grid-cols-2 rounded-lg bg-sunken p-1 md:hidden">
      {TABS.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="grid min-h-11 place-items-center rounded-md text-[15px] font-medium text-muted aria-[current]:bg-raised aria-[current]:text-ink aria-[current]:shadow-sm">
          {label}
        </Link>
      ))}
    </nav>
  );
}
