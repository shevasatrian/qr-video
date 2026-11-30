"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/akses", label: "Akses" },
  { href: "/admin/pengunjung", label: "Pengunjung" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu admin" className="-mb-px flex gap-1 overflow-x-auto">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={
              "whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium " +
              (active ? "border-white text-white" : "border-transparent text-white/75 hover:text-white")
            }
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
