"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AccountNav({ items }: { items: { href: string; label: string; icon: React.ReactNode }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Account" className="mx-auto flex max-w-5xl gap-1 px-4">
      {items.map((i) => {
        const on = i.href === "/account" ? path === i.href : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold ${on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {i.icon} {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
