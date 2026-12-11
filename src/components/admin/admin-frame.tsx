import Link from "next/link";
import { Home, UserRound } from "lucide-react";
import { requireAdmin } from "../../lib/auth/dal";
import { ROLE_LABEL, portalName } from "../../lib/auth/permissions";
import { navFor } from "../admin-nav-bridge";
import { DashSidebar } from "../dash/sidebar";
import { SignOutButton } from "../portal/sign-out-button";
import { Notice } from "../portal/notice";
import { EPHEMERAL } from "../../lib/data/persist";
import { BLOB } from "../../lib/content/store";

/** On Vercel, says plainly when the database or the image storage isn't connected yet, and how to fix it. */
function StorageWarnings() {
  const noImages = !!process.env.VERCEL && !BLOB;
  if (!EPHEMERAL && !noImages) return null;
  return (
    <div className="mb-8 space-y-3">
      {EPHEMERAL && (
        <Notice tone="warning" title="No database is connected, so changes here won't last">
          Accounts, payments and website content are lost whenever Vercel restarts the site. In Vercel, open this project, go to the Storage tab, add Upstash for Redis and connect it to this project, then redeploy.
        </Notice>
      )}
      {noImages && (
        <Notice tone="warning" title="Image storage isn't connected, so pictures can't be uploaded yet">
          In Vercel, open this project, go to the Storage tab, add a Blob store and connect it to this project, then redeploy.
        </Notice>
      )}
    </div>
  );
}

export async function AdminFrame({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");
  const groups = navFor(user.permissions);
  const item = "flex items-center gap-2 px-3 py-2 font-semibold text-foreground/75 hover:text-primary";
  return (
    <div className="min-h-svh bg-background lg:flex">
      <DashSidebar tone="dark" title={portalName(user.roles)} root="/admin" groups={groups} footer={
        <div className="space-y-1 text-sm">
          <div className="px-3 pb-2">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.roles.filter((r) => r !== "registered").map((r) => ROLE_LABEL[r]).join(", ")}</p>
          </div>
          <Link href="/account" className={item}><UserRound className="size-4" aria-hidden="true" /> My account</Link>
          <Link href="/home" className={item}><Home className="size-4" aria-hidden="true" /> Back to the website</Link>
          <SignOutButton className="w-full text-foreground/75" />
        </div>
      } />
      <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-10 lg:py-12"><div className="mx-auto max-w-7xl"><StorageWarnings />{children}</div></main>
    </div>
  );
}
