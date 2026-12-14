import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/dal";
import { db, eventStats } from "../../../lib/data/db";
import { day, mwk, pct } from "../../../lib/format";
import { DataTable, EmptyState, PageHeader, Pill, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import "../../../components/events/events-brand.css";
const STATUS = { published: <Pill tone="green">Published</Pill>, draft: <Pill>Draft</Pill>, cancelled: <Pill tone="red">Cancelled</Pill>, past: <Pill tone="blue">Finished</Pill> };

/** Events list (EVT-07, EVT-11): bookings against capacity, income and check-ins at a glance. */
export default async function EventsAdmin({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const sp = await searchParams;
  await requireAdmin("/admin/events", "events.manage");
  const events = [...db.events].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="events-brand space-y-6">
      {sp.done === "published" && <Notice tone="success" title="Event published." />}
      {sp.done === "draft" && <Notice tone="info" title="Saved as a draft. Only staff can see it." />}
      {sp.done === "deleted" && <Notice tone="info" title="Event deleted." />}
      <PageHeader title="Events" description="Create events, publish them, and follow bookings and check-in."
        actions={<Link href="/admin/events/new" className={btn.gold}>New event</Link>} />
      {events.length === 0 ? <EmptyState title="No events yet." action={<Link href="/admin/events/new" className={btn.outline}>Create the first event</Link>}>Published events show on the homepage, the calendar and in the member portal.</EmptyState> : (
      <DataTable caption="Events" head={["Event", "Date", "Status", "Booked", "Checked in", "Income", "Price (member / other)"]} minWidth={900}>
        {events.map((e) => {
          const s = eventStats(e.id);
          return (
            <tr key={e.id} className="hover:bg-surface/60">
              <td className="p-3"><Link href={`/admin/events/${e.id}`} className="font-semibold text-primary hover:underline">{e.title}</Link><span className="block text-xs text-muted-foreground">{[e.venue, e.membersOnly && "members only", e.mode === "apply" && "apply to attend"].filter(Boolean).join(", ")}</span></td>
              <td className="whitespace-nowrap p-3">{day(e.date)}</td><td className="p-3">{STATUS[e.status]}</td>
              <td className="p-3"><span className="tabular-nums font-semibold">{s.confirmed}</span>/{e.capacity}<div className="mt-1 h-1 w-24 overflow-hidden bg-surface" aria-hidden="true"><div className="h-full bg-primary" style={{ width: pct(s.confirmed, e.capacity) }} /></div></td>
              <td className="p-3 tabular-nums">{s.checkedIn ? `${s.checkedIn} (${pct(s.checkedIn, s.confirmed)})` : "None yet"}</td>
              <td className="p-3 tabular-nums">{mwk(s.income)}</td>
              <td className="p-3">{e.priceMember ? mwk(e.priceMember) : "Free"} / {e.priceNonMember ? mwk(e.priceNonMember) : "Free"}</td>
            </tr>
          );
        })}
      </DataTable>)}
    </div>
  );
}
