import Link from "next/link";
import { CalendarDays, CalendarRange, CircleUserRound, Gift, Home, LayoutDashboard, Receipt, ShieldCheck, ShieldEllipsis, Ticket } from "lucide-react";
import { requireUser } from "../../lib/auth/dal";
import { portalName } from "../../lib/auth/permissions";
import { isLocked, outstandingFor } from "../../lib/data/db";
import { DashSidebar, type SideGroup } from "../dash/sidebar";
import { SignOutButton } from "./sign-out-button";
import { StatusBadge } from "./status-badge";

/** Server frame for /account: enforces sign-in, then draws the member sidebar. Sits inside Suspense in the layout. */
export async function AccountFrame({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  const isAdmin = user.permissions.includes("admin.access");
  const owing = outstandingFor(user.id).length;
  const locked = isLocked(user.membership.state);
  const i = "size-4 shrink-0";
  const groups: SideGroup[] = [
    { items: [{ href: "/account", label: "Overview", icon: <LayoutDashboard className={i} aria-hidden="true" /> }] },
    { label: "Membership", items: [
      { href: "/account/invoices", label: "Invoices and payments", icon: <Receipt className={i} aria-hidden="true" />, badge: owing || undefined },
      { href: "/account/benefits", label: "Member benefits", icon: <Gift className={i} aria-hidden="true" />, locked },
    ] },
    { label: "What's on", items: [
      { href: "/account/events", label: "Events", icon: <CalendarDays className={i} aria-hidden="true" /> },
      { href: "/account/calendar", label: "Calendar", icon: <CalendarRange className={i} aria-hidden="true" /> },
      { href: "/account/tickets", label: "My tickets", icon: <Ticket className={i} aria-hidden="true" /> },
    ] },
    { label: "Account", items: [
      { href: "/account/profile", label: "Profile", icon: <CircleUserRound className={i} aria-hidden="true" /> },
      { href: "/account/security", label: "Security", icon: <ShieldEllipsis className={i} aria-hidden="true" /> },
    ] },
  ];
  return (
    <div className="min-h-svh bg-background lg:flex">
      <DashSidebar tone="light" title="Members" root="/account" groups={groups} footer={
        <div className="space-y-1 text-sm">
          <div className="px-3 pb-2">
            <p className="truncate font-semibold">{user.name}</p>
            <div className="mt-1.5"><StatusBadge state={user.membership.state} /></div>
          </div>
          {isAdmin && <Link href="/admin" className="flex items-center gap-2 px-3 py-2 font-semibold text-foreground/75 hover:text-primary"><ShieldCheck className="size-4" aria-hidden="true" /> {portalName(user.roles)}</Link>}
          <Link href="/home" className="flex items-center gap-2 px-3 py-2 font-semibold text-foreground/75 hover:text-primary"><Home className="size-4" aria-hidden="true" /> Back to the website</Link>
          <SignOutButton className="w-full text-foreground/75" />
        </div>
      } />
      <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-10 lg:py-12"><div className="mx-auto max-w-5xl">{children}</div></main>
    </div>
  );
}
