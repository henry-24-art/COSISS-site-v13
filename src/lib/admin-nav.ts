import { BarChart3, CalendarDays, FileText, Gauge, History, Landmark, Settings, Users, type LucideIcon } from "lucide-react";
import type { Permission } from "./auth/permissions";

/** One config drives the whole admin sidebar (TRD section 8). Items the person can't use are not rendered at all.
 *  `built: false` items show as disabled "Soon" until their screens exist. */
export type NavItem = { href: string; label: string; icon: LucideIcon; permission?: Permission; built: boolean };
export type NavGroup = { label: string; items: NavItem[] };

export const ADMIN_NAV: NavGroup[] = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: Gauge, built: true }] },
  { label: "People", items: [
    { href: "/admin/members", label: "Members", icon: Users, permission: "members.view", built: true },
    { href: "/admin/audit", label: "Audit log", icon: History, permission: "audit.view", built: true },
  ] },
  { label: "Money", items: [{ href: "/admin/finance", label: "Finance", icon: Landmark, permission: "finance.view", built: false }] },
  { label: "Society", items: [
    { href: "/admin/events", label: "Events", icon: CalendarDays, permission: "events.manage", built: false },
    { href: "/admin/content", label: "Website content", icon: FileText, permission: "content.edit", built: false },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3, permission: "analytics.view", built: false },
  ] },
  { label: "System", items: [{ href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.manage", built: false }] },
];

export function navFor(permissions: readonly Permission[]): NavGroup[] {
  return ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || permissions.includes(i.permission)) })).filter((g) => g.items.length);
}
