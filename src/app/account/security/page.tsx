import { LogOut, MonitorSmartphone, ShieldAlert } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { ACTION_LABEL, store } from "../../../lib/auth/store";
import { dayTime } from "../../../lib/format";
import { PageHeader, Panel, Pill, btn } from "../../../components/dash/ui";
import { signOut, signOutEverywhere } from "../../(auth)/actions";

/** My security page (AUD-06, AUTH-08): recent sign-ins and devices, and signing out here or everywhere. */
export default async function SecurityPage() {
  const user = await requireUser("/account/security");
  const mine = store.audit.filter((a) => a.userId === user.id).slice(0, 12);
  const failed = mine.filter((a) => a.action === "sign_in_failed").length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Security" description="Every sign-in to your account is recorded. If you see one you don't recognise, sign out everywhere." />
      {failed > 0 && <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"><ShieldAlert className="size-5 text-amber-700" aria-hidden="true" /> {failed} failed sign-in {failed === 1 ? "attempt" : "attempts"} recently.</div>}
      <Panel title="Recent activity" icon={<MonitorSmartphone className="size-5 text-primary" aria-hidden="true" />}>
        {mine.length === 0 ? <p className="text-sm text-muted-foreground">Nothing recorded yet.</p> : (
          <ul className="divide-y">{mine.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div><p className="font-semibold">{ACTION_LABEL[a.action]} {a.action === "sign_in_failed" && <Pill tone="red">Failed</Pill>}</p><p className="text-muted-foreground">{a.device} · {a.ip} · {a.location}</p></div>
              <time dateTime={new Date(a.at).toISOString()} className="text-muted-foreground">{dayTime(a.at)}</time>
            </li>))}</ul>
        )}
      </Panel>
      <Panel title="Sign out">
        <div className="flex flex-wrap gap-3">
          <form action={signOut}><button className={btn.outline}><LogOut className="size-4" aria-hidden="true" /> Sign out on this device</button></form>
          <form action={signOutEverywhere}><button className={btn.danger}><LogOut className="size-4" aria-hidden="true" /> Sign out on all devices</button></form>
        </div>
      </Panel>
    </div>
  );
}
