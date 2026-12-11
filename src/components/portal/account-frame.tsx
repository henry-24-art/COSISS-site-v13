import Link from "next/link";
import { LayoutDashboard, ShieldCheck, ShieldEllipsis } from "lucide-react";
import { requireUser } from "../../lib/auth/dal";
import { LogoMark } from "../shared/logo-mark";
import { SignOutButton } from "./sign-out-button";
import { AccountNav } from "./account-nav";

/** Server frame for /account: enforces sign-in, then draws header + tabs. Sits inside Suspense in the layout. */
export async function AccountFrame({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  const isAdmin = user.permissions.includes("admin.access");
  const first = user.name.split(" ")[0];
  return (
    <div className="min-h-svh bg-surface/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/home" className="flex items-center gap-2 font-black uppercase tracking-[0.14em]"><LogoMark size={30} /> COSISS</Link>
          <div className="flex items-center gap-1">
            <span className="hidden text-sm text-muted-foreground sm:inline">Hi, {first}</span>
            {isAdmin && <Link href="/admin" className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold hover:bg-surface"><ShieldCheck className="size-4" aria-hidden="true" /> Admin</Link>}
            <SignOutButton />
          </div>
        </div>
        <AccountNav items={[
          { href: "/account", label: "Dashboard", icon: <LayoutDashboard className="size-4" aria-hidden="true" /> },
          { href: "/account/security", label: "Security", icon: <ShieldEllipsis className="size-4" aria-hidden="true" /> },
        ]} />
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
