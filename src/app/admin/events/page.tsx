import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { db, eventStats } from "../../../lib/demo/db";
import { day, mwk, pct } from "../../../lib/format";
import { DataTable, PageHeader, Pill, btn } from "../../../components/dash/ui";

const STATUS = { published: <Pill tone="green">Published</Pill>, draft: <Pill>Draft</Pill>, cancelled: <Pill tone="red">Cancelled</Pill>, past: <Pill tone="blue">Finished</Pill> };

/** Events list (EVT-07, EVT-11): bookings against capacity, income and check-ins at a glance. */
export default async function EventsAdmin() {
  await requireAdmin("/admin/events", "events.manage");
  const events = [...db.events].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Events" title="Events" description="Open an event for its bookings and check-in. Creating events gets its own page (UX-01) when the API lands."
        actions={<span className={`${btn.gold} opacity-60`} aria-disabled="true" title="Arrives with the API"><CalendarPlus className="size-4" aria-hidden="true" /> New event (soon)</span>} />
      <DataTable caption="Events" head={["Event", "Date", "Status", "Booked", "Checked in", "Income", "Price (member / other)"]} minWidth={900}>
        {events.map((e) => {
          const s = eventStats(e.id);
          return (
            <tr key={e.id} className="hover:bg-surface/60">
              <td className="p-3"><Link href={`/admin/events/${e.id}`} className="font-semibold text-primary hover:underline">{e.title}</Link><span className="block text-xs text-muted-foreground">{e.venue}{e.membersOnly ? " · members only" : ""}{e.mode === "apply" ? " · apply to attend" : ""}</span></td>
              <td className="whitespace-nowrap p-3">{day(e.date)}</td><td className="p-3">{STATUS[e.status]}</td>
              <td className="p-3"><span className="tabular-nums font-semibold">{s.confirmed}</span>/{e.capacity}<div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-surface" aria-hidden="true"><div className="h-full rounded-full bg-primary" style={{ width: pct(s.confirmed, e.capacity) }} /></div></td>
              <td className="p-3 tabular-nums">{e.status === "past" ? `${s.checkedIn} (${pct(s.checkedIn, s.confirmed)})` : "Not started"}</td>
              <td className="p-3 tabular-nums">{mwk(s.income)}</td>
              <td className="p-3">{e.priceMember ? mwk(e.priceMember) : "Free"} / {e.priceNonMember ? mwk(e.priceNonMember) : "Free"}</td>
            </tr>
          );
        })}
      </DataTable>
    </div>
  );
}
