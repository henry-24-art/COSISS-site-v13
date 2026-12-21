import { LayoutTemplate, BarChart3, CalendarDays, CalendarRange, ClipboardList, Gauge, HandHeart, History, Images, Inbox, KeyRound, Landmark, Megaphone, Newspaper, ReceiptText, Settings, Users, type LucideIcon } from "lucide-react";
import type { Permission } from "./auth/permissions";

/** One config drives the whole admin sidebar (TRD section 22.3). Items the person can't use are not rendered at all,
 *  and empty groups disappear. `built: false` items show as disabled "Soon" until their screens exist. */
export type NavItem = { href: string; label: string; icon: LucideIcon; permission?: Permission; built: boolean };
export type NavGroup = { label: string; items: NavItem[] };

export const ADMIN_NAV: NavGroup[] = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: Gauge, built: true }] },
  { label: "Members", items: [
    { href: "/admin/members", label: "Member register", icon: Users, permission: "members.view", built: true },
    { href: "/admin/applications", label: "Applications", icon: ClipboardList, permission: "members.view", built: true },
  ] },
  { label: "Events and dates", items: [
    { href: "/admin/events", label: "Events", icon: CalendarDays, permission: "events.manage", built: true },
    { href: "/admin/calendar", label: "Calendar", icon: CalendarRange, permission: "calendar.manage", built: true },
  ] },
  { label: "Publicity", items: [
    { href: "/admin/announcements", label: "Announcements", icon: Megaphone, permission: "news.manage", built: true },
    { href: "/admin/news", label: "News", icon: Newspaper, permission: "news.manage", built: true },
    { href: "/admin/media", label: "Pictures and gallery", icon: Images, permission: "media.manage", built: true },
  ] },
  { label: "Finance", items: [
    { href: "/admin/finance", label: "Treasurer dashboard", icon: Landmark, permission: "finance.view", built: true },
    { href: "/admin/invoices", label: "Invoices", icon: ReceiptText, permission: "finance.view", built: true },
    { href: "/admin/donations", label: "Donations", icon: HandHeart, permission: "finance.view", built: true },
  ] },
  { label: "Insights", items: [{ href: "/admin/analytics", label: "Analytics", icon: BarChart3, permission: "analytics.view", built: true }] },
  { label: "Website", items: [
    { href: "/admin/website", label: "Website builder", icon: LayoutTemplate, permission: "content.edit", built: true },
    { href: "/admin/inbox", label: "Inbox", icon: Inbox, permission: "content.edit", built: false },
  ] },
  { label: "Settings", items: [
    { href: "/admin/roles", label: "Roles and permissions", icon: KeyRound, permission: "users.manage", built: true },
    { href: "/admin/audit", label: "Audit log", icon: History, permission: "audit.view", built: true },
    { href: "/admin/settings", label: "Site, email, payments", icon: Settings, permission: "settings.manage", built: false },
  ] },
];

export function navFor(permissions: readonly Permission[]): NavGroup[] {
  return ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || permissions.includes(i.permission)) })).filter((g) => g.items.length);
}
