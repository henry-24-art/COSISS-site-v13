"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

type Item = { href: string; label: string; built: boolean; icon: React.ReactNode };
type Group = { label: string; items: Item[] };

function Links({ groups, onNavigate }: { groups: Group[]; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-6">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="label px-3 text-white/50">{g.label}</p>
          <ul className="mt-2 space-y-1">
            {g.items.map(({ href, label, built, icon }) => {
              const on = href === "/admin" ? path === href : path.startsWith(href);
              return (
                <li key={href}>
                  {built ? (
                    <Link href={href} onClick={onNavigate} aria-current={on ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold ${on ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                      {icon} {label}
                    </Link>
                  ) : (
                    <span aria-disabled="true" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-white/35">
                      {icon} {label}
                      <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider">Soon</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebar({ groups, footer }: { groups: Group[]; footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between bg-[#0b1d45] px-4 py-3 text-white lg:hidden">
        <span className="font-black uppercase tracking-[0.14em]">COSISS Admin</span>
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="grid size-10 place-items-center rounded-md hover:bg-white/10"><Menu className="size-5" aria-hidden="true" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative h-full w-72 max-w-[85%] overflow-y-auto bg-[#0b1d45] p-4 text-white">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="mb-4 grid size-10 place-items-center rounded-md hover:bg-white/10"><X className="size-5" aria-hidden="true" /></button>
            <Links groups={groups} onNavigate={() => setOpen(false)} />
            <div className="mt-8 border-t border-white/15 pt-4">{footer}</div>
          </div>
        </div>
      )}
      <aside className="hidden w-64 shrink-0 bg-[#0b1d45] p-4 text-white lg:flex lg:flex-col">
        <p className="px-3 py-3 font-black uppercase tracking-[0.14em]">COSISS Admin</p>
        <div className="mt-4 flex-1"><Links groups={groups} /></div>
        <div className="border-t border-white/15 pt-4">{footer}</div>
      </aside>
    </>
  );
}
