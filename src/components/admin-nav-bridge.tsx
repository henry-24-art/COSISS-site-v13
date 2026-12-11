import { navFor as base } from "../lib/admin-nav";
import type { Permission } from "../lib/auth/permissions";

/** Turns the nav config into plain data a client component can take: icons become rendered elements. */
export function navFor(permissions: readonly Permission[]) {
  return base(permissions).map((g) => ({ label: g.label, items: g.items.map((i) => ({ href: i.href, label: i.label, built: i.built, icon: <i.icon className="size-4" aria-hidden="true" /> })) }));
}
