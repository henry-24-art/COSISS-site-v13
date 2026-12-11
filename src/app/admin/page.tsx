import { Banknote, CalendarDays, UserCheck, Users } from "lucide-react";
import { requireAdmin } from "../../lib/auth/dal";
import { EVENTS, REGISTER } from "../../lib/auth/sample-data";
import { store } from "../../lib/auth/store";

const LABEL = { sign_in: "Signed in", sign_in_failed: "Failed sign-in", sign_in_blocked: "Blocked", sign_in_banned: "Refused (suspended)", sign_out: "Signed out", sign_out_all: "Signed out everywhere", export_members: "Exported members" } as const;

export default async function AdminHome() {
  const user = await requireAdmin("/admin");
  const can = (p: string) => user.permissions.includes(p as never);
  const active = REGISTER.filter((r) => r.state === "active").length;
  const unpaid = REGISTER.filter((r) => r.invoice === "outstanding").length;
  const cards = [
    { label: "Members on the register", value: REGISTER.length, Icon: Users, show: can("members.view") },
    { label: "Active members", value: active, Icon: UserCheck, show: can("members.view") },
    { label: "Upcoming events", value: EVENTS.length, Icon: CalendarDays, show: true },
    { label: "Unpaid invoices", value: unpaid, Icon: Banknote, show: can("finance.view") },
    { label: "Collected this year (sample)", value: `MWK ${(active * 5000).toLocaleString("en-GB")}`, Icon: Banknote, show: can("finance.view") },
  ].filter((c) => c.show);

  return (
    <div className="space-y-8">
      <div><p className="label text-primary">Admin console</p><h1 className="display mt-2 text-4xl sm:text-5xl">Hello, {user.name.split(" ")[0]}</h1>
        <p className="mt-2 text-muted-foreground">You only see what your roles allow. Sample data until the API is connected.</p></div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ label, value, Icon }) => (
          <li key={label} className="rounded-2xl border bg-background p-5">
            <Icon className="size-5 text-primary" aria-hidden="true" />
            <p className="mt-3 text-3xl font-black">{value}</p><p className="text-sm text-muted-foreground">{label}</p>
          </li>))}
      </ul>
      {can("audit.view") && (
        <section aria-labelledby="rec" className="rounded-2xl border bg-background p-5">
          <h2 id="rec" className="font-bold">Recent activity</h2>
          <ul className="mt-3 divide-y">{store.audit.slice(0, 6).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div><p className="font-semibold">{a.who} · {LABEL[a.action]}</p><p className="text-muted-foreground">{a.device} · {a.ip}</p></div>
              <time dateTime={new Date(a.at).toISOString()} className="text-muted-foreground">{new Date(a.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" })}</time>
            </li>))}</ul>
        </section>
      )}
    </div>
  );
}
