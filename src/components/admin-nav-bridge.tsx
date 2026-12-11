import { navFor as base } from "../lib/admin-nav";
import type { Permission } from "../lib/auth/permissions";
import type { SideGroup } from "./dash/sidebar";

/** Turns the nav config into plain data a client component can take: icons become rendered elements. */
export function navFor(permissions: readonly Permission[]): SideGroup[] {
  return base(permissions).map((g) => ({ label: g.label, items: g.items.map((i) => ({ href: i.href, label: i.label, built: i.built, icon: <i.icon className="size-4 shrink-0" aria-hidden="true" /> })) }));
}
