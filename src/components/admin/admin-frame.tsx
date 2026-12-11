import Link from "next/link";
import { requireAdmin } from "../../lib/auth/dal";
import { ROLE_LABEL } from "../../lib/auth/permissions";
import { navFor } from "../admin-nav-bridge";
import { AdminSidebar } from "./admin-sidebar";
import { SignOutButton } from "../portal/sign-out-button";

export async function AdminFrame({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");
  const groups = navFor(user.permissions);
  return (
    <div className="min-h-svh bg-surface/40 lg:flex">
      <AdminSidebar groups={groups} footer={
        <div className="space-y-2 text-sm">
          <p className="px-3 font-semibold">{user.name}</p>
          <p className="px-3 text-xs text-white/60">{user.roles.map((r) => ROLE_LABEL[r]).join(", ")}</p>
          <Link href="/account" className="block rounded-md px-3 py-2 text-white/80 hover:bg-white/10">My account</Link>
          <SignOutButton className="w-full text-white/80 hover:bg-white/10" />
        </div>
      } />
      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
