"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Lock, Menu, X } from "lucide-react";
import { LogoMark } from "../shared/logo-mark";

/** One sidebar for both signed-in areas (TRD 22.3): grouped links, the current page marked, a slide-out panel on phones.
 *  tone "light" is the member portal (white and gold), tone "dark" the admin console (navy). */
export type SideItem = { href: string; label: string; icon: React.ReactNode; built?: boolean; locked?: boolean; badge?: string | number };
export type SideGroup = { label?: string; items: SideItem[] };

const T = {
  light: {
    aside: "border-r bg-card text-foreground",
    group: "text-muted-foreground",
    on: "bg-[#fff4d1] text-foreground shadow-[inset_3px_0_0_var(--accent)]",
    off: "text-foreground/70 hover:bg-surface hover:text-foreground",
    dim: "text-foreground/35",
    badge: "bg-accent text-accent-foreground",
    bar: "border-b bg-card text-foreground",
    rule: "border-border",
  },
  dark: {
    aside: "bg-[#0b1d45] text-white",
    group: "text-white/50",
    on: "bg-white/15 text-white shadow-[inset_3px_0_0_var(--accent)]",
    off: "text-white/75 hover:bg-white/10 hover:text-white",
    dim: "text-white/35",
    badge: "bg-accent text-accent-foreground",
    bar: "bg-[#0b1d45] text-white",
    rule: "border-white/15",
  },
};

function Links({ groups, tone, root, onNavigate }: { groups: SideGroup[]; tone: keyof typeof T; root: string; onNavigate?: () => void }) {
  const path = usePathname();
  const t = T[tone];
  return (
    <nav aria-label={tone === "dark" ? "Admin" : "Account"} className="space-y-6">
      {groups.map((g, gi) => (
        <div key={g.label ?? gi}>
          {g.label && <p className={`px-3 text-xs font-semibold ${t.group}`}>{g.label}</p>}
          <ul className="mt-2 space-y-1">
            {g.items.map(({ href, label, built = true, locked, badge, icon }) => {
              const on = href === root ? path === href : path.startsWith(href);
              if (!built) {
                return (
                  <li key={href}>
                    <span aria-disabled="true" className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold ${t.dim}`}>
                      {icon} {label}
                      <span className="ml-auto rounded bg-current/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Soon</span>
                    </span>
                  </li>
                );
              }
              return (
                <li key={href}>
                  <Link href={href} onClick={onNavigate} aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${on ? t.on : t.off}`}>
                    {icon} <span className="truncate">{label}</span>
                    {locked && <Lock className="ml-auto size-3.5 opacity-60" aria-label="Locked until your membership is paid" />}
                    {badge !== undefined && !locked && <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${t.badge}`}>{badge}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function DashSidebar({ groups, tone, title, root, footer }: { groups: SideGroup[]; tone: keyof typeof T; title: string; root: string; footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const t = T[tone];
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const brand = (
    <Link href="/home" className="flex items-center gap-2.5 px-3 py-2 font-black uppercase tracking-[0.14em]">
      <LogoMark size={30} /> <span>COSISS <span className="font-semibold normal-case tracking-normal opacity-70">{title}</span></span>
    </Link>
  );

  return (
    <>
      <div className={`sticky top-0 z-30 flex items-center justify-between px-3 py-2 lg:hidden ${t.bar}`}>
        {brand}
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="grid size-11 place-items-center rounded-md hover:bg-current/10"><Menu className="size-5" aria-hidden="true" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className={`dash-drawer relative flex h-full w-72 max-w-[85%] flex-col overflow-y-auto p-4 ${t.aside}`}>
            <div className="mb-4 flex items-center justify-between">{brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-10 place-items-center rounded-md hover:bg-current/10"><X className="size-5" aria-hidden="true" /></button>
            </div>
            <div className="flex-1"><Links groups={groups} tone={tone} root={root} onNavigate={() => setOpen(false)} /></div>
            <div className={`mt-8 border-t pt-4 ${t.rule}`}>{footer}</div>
          </div>
        </div>
      )}
      <aside className={`sticky top-0 hidden h-svh w-64 shrink-0 flex-col overflow-y-auto p-4 lg:flex ${t.aside}`}>
        {brand}
        <div className="mt-6 flex-1"><Links groups={groups} tone={tone} root={root} /></div>
        <div className={`border-t pt-4 ${t.rule}`}>{footer}</div>
      </aside>
    </>
  );
}
