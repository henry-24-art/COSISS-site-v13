import { LogOut, MonitorSmartphone } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { store } from "../../../lib/auth/store";
import { signOut, signOutEverywhere } from "../../(auth)/actions";

const LABEL = { sign_in: "Signed in", sign_in_failed: "Failed sign-in", sign_in_blocked: "Blocked (too many attempts)", sign_in_banned: "Refused (suspended)", sign_out: "Signed out", sign_out_all: "Signed out of all devices", export_members: "Exported members" } as const;

export default async function SecurityPage() {
  const user = await requireUser("/account/security");
  const mine = store.audit.filter((a) => a.userId === user.id).slice(0, 10);
  return (
    <div className="space-y-8">
      <div><p className="label text-primary">Security</p><h1 className="display mt-2 text-4xl sm:text-5xl">Your sign-ins</h1>
        <p className="mt-2 text-muted-foreground">Every sign-in to your account is recorded. If you see one you don&apos;t recognise, sign out everywhere.</p></div>
      <section aria-labelledby="recent" className="rounded-2xl border bg-background p-5">
        <h2 id="recent" className="flex items-center gap-2 font-bold"><MonitorSmartphone className="size-5 text-primary" aria-hidden="true" /> Recent activity</h2>
        {mine.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Nothing recorded yet.</p> : (
          <ul className="mt-3 divide-y">{mine.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div><p className="font-semibold">{LABEL[a.action]}</p><p className="text-muted-foreground">{a.device} · {a.ip} · {a.location}</p></div>
              <time dateTime={new Date(a.at).toISOString()} className="text-muted-foreground">{new Date(a.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" })}</time>
            </li>))}</ul>
        )}
      </section>
      <section aria-labelledby="out" className="rounded-2xl border bg-background p-5">
        <h2 id="out" className="font-bold">Sign out</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <form action={signOut}><button className="inline-flex h-11 items-center gap-2 rounded-md border px-5 text-sm font-bold hover:bg-surface"><LogOut className="size-4" aria-hidden="true" /> Sign out on this device</button></form>
          <form action={signOutEverywhere}><button className="inline-flex h-11 items-center gap-2 rounded-md bg-destructive px-5 text-sm font-bold text-white hover:opacity-90"><LogOut className="size-4" aria-hidden="true" /> Sign out on all devices</button></form>
        </div>
      </section>
    </div>
  );
}
