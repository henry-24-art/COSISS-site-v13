import { requireAdmin } from "../../../lib/auth/dal";
import { db, eventStats } from "../../../lib/data/db";
import { STATE_COLOR, STATE_LABEL, countBy, membershipCounts, newMembersByMonth, register } from "../../../lib/data/reports";
import { mwk, pct } from "../../../lib/format";
import { BarList, ColumnChart, DataTable, PageHeader, Panel, StatCard } from "../../../components/dash/ui";

/** Membership and event analytics (ANL-01, ANL-02, ANL-05). Income columns need finance.view as well. */
export default async function AnalyticsPage() {
  const user = await requireAdmin("/admin/analytics", "analytics.view");
  const money = user.permissions.includes("finance.view");
  const c = membershipCounts();
  const people = register();
  const members = people.filter((u) => u.membership.state === "active" || u.membership.state === "renewal_due");
  const lastYear = people.filter((u) => (u.membership.since ?? 9999) <= 2025 && u.membership.state !== "alumni");
  const renewed = lastYear.filter((u) => u.membership.state === "active" || u.membership.state === "renewal_due").length;
  const events = db.events.filter((e) => e.status !== "draft");
  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description="Who our members are, how many renew, and how events are doing." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active members" value={c.active + c.renewal_due} tone="green" />
        <StatCard label="Renewal rate" value={pct(renewed, lastYear.length)} hint={`${renewed} of ${lastYear.length} members from earlier years renewed`} tone="blue" />
        <StatCard label="In grace or lapsed" value={c.grace + c.lapsed} hint={c.grace + c.lapsed ? "Worth a reminder" : undefined} tone="gold" />
        <StatCard label="Alumni" value={c.alumni} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Membership states"><BarList label="Members by state" items={(["active", "renewal_due", "grace", "lapsed", "pending", "alumni"] as const).map((s) => ({ label: STATE_LABEL[s], value: c[s], color: STATE_COLOR[s] }))} /></Panel>
        <Panel title="New members per month"><ColumnChart caption="New members per month" data={newMembersByMonth().map((d, i, a) => ({ ...d, highlight: i === a.length - 1 }))} height={170} /></Panel>
        <Panel title="Active members by programme"><BarList label="Active members by programme" items={countBy(members, (u) => u.programme.replace("BSc ", "").replace(" (ODL)", ""))} /></Panel>
        <Panel title="Active members by year of study"><BarList label="Active members by year of study" items={countBy(members, (u) => (u.yearOfStudy ? `Year ${u.yearOfStudy}` : "Not set")).sort((a, b) => a.label.localeCompare(b.label))} /></Panel>
      </div>
      <Panel title="Events">
        <DataTable caption="Event analytics" head={["Event", "Booked", "Fill rate", "Applications", "Attendance", ...(money ? ["Income"] : [])]} minWidth={720}
          empty={events.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No events published yet.</p> : undefined}>
          {events.map((e) => { const s = eventStats(e.id); return (
            <tr key={e.id}><td className="p-3 font-semibold">{e.title}</td><td className="p-3 tabular-nums">{s.confirmed}</td><td className="p-3 tabular-nums">{pct(s.confirmed, e.capacity)}</td><td className="p-3 tabular-nums">{s.applied}</td><td className="p-3 tabular-nums">{e.status === "past" ? pct(s.checkedIn, s.confirmed) : "Not yet"}</td>{money && <td className="p-3 tabular-nums">{mwk(s.income)}</td>}</tr>); })}
        </DataTable>
      </Panel>
    </div>
  );
}
