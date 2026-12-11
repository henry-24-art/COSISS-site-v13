import Link from "next/link";
import { AlertTriangle, Banknote, CalendarDays, ClipboardList, History, ReceiptText, ShieldAlert, UserCheck, Users } from "lucide-react";
import { requireAdmin } from "../../lib/auth/dal";
import { ACTION_LABEL, recentFailures, store } from "../../lib/auth/store";
import { db, eventStats } from "../../lib/demo/db";
import { STATE_COLOR, STATE_LABEL, STATE_ORDER, financeSummary, incomeByMonth, membershipCounts } from "../../lib/demo/reports";
import { dayTime, mwk, pct, plural, shortDay } from "../../lib/format";
import { BarList, ColumnChart, DateTile, PageHeader, Panel, PanelLink, Pill, StatCard } from "../../components/dash/ui";
import type { Permission } from "../../lib/auth/permissions";

/** Admin dashboard: the numbers and to-dos each person's roles allow, nothing else (ACL-06). */
export default async function AdminHome() {
  const user = await requireAdmin("/admin");
  const can = (p: Permission) => user.permissions.includes(p);
  const counts = membershipCounts();
  const fin = financeSummary("month");
  const pendingApps = db.applications.filter((a) => a.status === "invoice_issued").length;
  const overdue = db.invoices.filter((i) => i.status === "overdue").length;
  const upcoming = db.events.filter((e) => e.status === "published").sort((a, b) => a.date.localeCompare(b.date));
  const failedRecent = recentFailures();

  const todo = [
    can("members.view") && pendingApps > 0 && { href: "/admin/applications", text: `${plural(pendingApps, "membership application")} waiting for payment`, Icon: ClipboardList },
    can("finance.view") && fin.review.length > 0 && { href: "/admin/finance?status=needs_review", text: `${plural(fin.review.length, "payment")} to review (paid after the place hold expired)`, Icon: AlertTriangle },
    can("finance.view") && overdue > 0 && { href: "/admin/invoices?status=overdue", text: `${plural(overdue, "overdue invoice")}`, Icon: ReceiptText },
    can("finance.view") && fin.pending.length > 0 && { href: "/admin/finance?status=pending", text: `${plural(fin.pending.length, "payment")} still pending after 15 minutes`, Icon: Banknote },
    can("audit.view") && failedRecent.length > 0 && { href: "/admin/audit?action=sign_in_failed", text: `${plural(failedRecent.length, "failed sign-in")} in the last 24 hours`, Icon: ShieldAlert },
  ].filter(Boolean) as { href: string; text: string; Icon: typeof Users }[];

  return (
    <div className="space-y-6">
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="You only see what your roles allow. Member and finance figures are sample records until the API is connected." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {can("members.view") && <StatCard label="Active members" value={counts.active + counts.renewal_due} hint={`${counts.grace} in grace, ${counts.lapsed} lapsed`} icon={<UserCheck className="size-4" aria-hidden="true" />} tone="green" href="/admin/members?status=active" />}
        {can("members.view") && <StatCard label="Applications waiting" value={pendingApps} hint="Invoice issued, not yet paid" icon={<ClipboardList className="size-4" aria-hidden="true" />} tone={pendingApps ? "gold" : "default"} href="/admin/applications" />}
        {can("finance.view") && <StatCard label="Received this month" value={mwk(fin.received)} hint={`${fin.count} payments, fees ${mwk(fin.fees)}`} icon={<Banknote className="size-4" aria-hidden="true" />} tone="blue" href="/admin/finance" />}
        {can("finance.view") && <StatCard label="Outstanding dues" value={mwk(fin.outstandingTotal)} hint={`${fin.outstandingCount} unpaid invoices`} icon={<ReceiptText className="size-4" aria-hidden="true" />} href="/admin/invoices?status=open" />}
        {!can("finance.view") && <StatCard label="Upcoming events" value={upcoming.length} hint={upcoming[0] ? `Next: ${shortDay(upcoming[0].date)}` : "None scheduled"} icon={<CalendarDays className="size-4" aria-hidden="true" />} href={can("events.manage") ? "/admin/events" : undefined} />}
        {!can("members.view") && can("analytics.view") && <StatCard label="Members (all states)" value={Object.values(counts).reduce((a, b) => a + b, 0)} icon={<Users className="size-4" aria-hidden="true" />} href="/admin/analytics" />}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <Panel title="Needs your attention" icon={<AlertTriangle className="size-5 text-accent" aria-hidden="true" />}>
          {todo.length === 0 ? <p className="text-sm text-muted-foreground">Nothing waiting. Nice.</p> : (
            <ul className="space-y-2">{todo.map(({ href, text, Icon }) => (
              <li key={href}><Link href={href} className="flex items-center gap-3 border-l-[3px] border-accent py-2 pl-4 text-sm font-semibold hover:text-primary"><Icon className="size-4 shrink-0 text-amber-700" aria-hidden="true" /> {text}</Link></li>))}</ul>
          )}
        </Panel>
        {(can("members.view") || can("analytics.view")) && (
          <Panel title="Membership by state" icon={<Users className="size-5 text-primary" aria-hidden="true" />} action={can("analytics.view") && <PanelLink href="/admin/analytics">Analytics</PanelLink>}>
            <BarList label="Members by membership state" items={STATE_ORDER.filter((s) => s !== "none").map((s) => ({ label: STATE_LABEL[s], value: counts[s], color: STATE_COLOR[s] }))} />
          </Panel>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {can("finance.view") && (
          <Panel title="Money received, last 6 months" icon={<Banknote className="size-5 text-primary" aria-hidden="true" />} action={<PanelLink href="/admin/finance">Treasurer dashboard</PanelLink>}>
            <ColumnChart caption="Money received per month" data={incomeByMonth()} format={mwk} />
          </Panel>
        )}
        <Panel title="Upcoming events" icon={<CalendarDays className="size-5 text-primary" aria-hidden="true" />} action={can("events.manage") && <PanelLink href="/admin/events">All events</PanelLink>}>
          <ul className="divide-y">{upcoming.map((e) => {
            const s = eventStats(e.id);
            return (
              <li key={e.id} className="flex items-center gap-3 py-3 text-sm">
                <DateTile date={e.date} />
                <div className="min-w-0 flex-1">
                  {can("events.manage") ? <Link href={`/admin/events/${e.id}`} className="block truncate font-semibold hover:underline">{e.title}</Link> : <p className="truncate font-semibold">{e.title}</p>}
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface" aria-hidden="true"><div className="dash-bar h-full rounded-full bg-primary" style={{ width: pct(s.confirmed, e.capacity) }} /></div>
                </div>
                <span className="shrink-0 text-right tabular-nums"><b>{s.confirmed}</b>/{e.capacity}<span className="block text-xs text-muted-foreground">{s.applied ? `${s.applied} to review` : "booked"}</span></span>
              </li>);
          })}</ul>
        </Panel>
        {can("audit.view") && (
          <Panel title="Recent activity" icon={<History className="size-5 text-primary" aria-hidden="true" />} action={<PanelLink href="/admin/audit">Audit log</PanelLink>} className={can("finance.view") ? "xl:col-span-2" : ""}>
            <ul className="divide-y">{store.audit.slice(0, 7).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div><p className="font-semibold">{a.who}, {ACTION_LABEL[a.action]} {a.action === "sign_in_failed" && <Pill tone="red">Failed</Pill>}</p><p className="text-muted-foreground">{a.device}, {a.ip}{a.detail ? `, ${a.detail}` : ""}</p></div>
                <time dateTime={new Date(a.at).toISOString()} className="text-muted-foreground">{dayTime(a.at)}</time>
              </li>))}</ul>
          </Panel>
        )}
      </div>
    </div>
  );
}
