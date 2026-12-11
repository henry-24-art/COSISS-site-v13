import Link from "next/link";
import { Home, UserRound } from "lucide-react";
import { requireAdmin } from "../../lib/auth/dal";
import { ROLE_LABEL } from "../../lib/auth/permissions";
import { navFor } from "../admin-nav-bridge";
import { DashSidebar } from "../dash/sidebar";
import { SignOutButton } from "../portal/sign-out-button";

export async function AdminFrame({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");
  const groups = navFor(user.permissions);
  const item = "flex items-center gap-2 rounded-md px-3 py-2 font-semibold text-white/80 hover:bg-white/10 hover:text-white";
  return (
    <div className="min-h-svh bg-surface/50 lg:flex">
      <DashSidebar tone="dark" title="Admin" root="/admin" groups={groups} footer={
        <div className="space-y-1 text-sm">
          <div className="px-3 pb-2">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="text-xs text-white/60">{user.roles.map((r) => ROLE_LABEL[r]).join(", ")}</p>
          </div>
          <Link href="/account" className={item}><UserRound className="size-4" aria-hidden="true" /> My account</Link>
          <Link href="/home" className={item}><Home className="size-4" aria-hidden="true" /> Back to the website</Link>
          <SignOutButton className="w-full text-white/80 hover:bg-white/10 hover:text-white" />
        </div>
      } />
      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10"><div className="mx-auto max-w-7xl">{children}</div></main>
    </div>
  );
}
