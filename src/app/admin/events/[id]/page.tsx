import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Download, ScanLine } from "lucide-react";
import { requireAdmin } from "../../../../lib/auth/dal";
import { bookingsForEvent, eventById, eventStats, userById } from "../../../../lib/demo/db";
import { day, mwk, pct } from "../../../../lib/format";
import { DataTable, PageHeader, Panel, Pill, StatCard, Tabs, btn } from "../../../../components/dash/ui";
import { PageSkeleton } from "../../../../components/portal/skeleton";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };
export default function EventDetail(props: Props) {
  return <Suspense fallback={<PageSkeleton />}><Detail {...props} /></Suspense>;
}

const BOOKING = { confirmed: <Pill tone="green">Confirmed</Pill>, awaiting_payment: <Pill tone="amber">Awaiting payment</Pill>, applied: <Pill tone="blue">Applied</Pill>, waitlisted: <Pill>Waitlisted</Pill>, cancelled: <Pill tone="red">Cancelled</Pill> };

/** Event admin page (EVT-17, P1 tabs): Overview | Bookings | Check-in. */
async function Detail({ params, searchParams }: Props) {
  await requireAdmin("/admin/events", "events.manage");
  const { id } = await params;
  const { tab = "overview" } = await searchParams;
  const e = eventById(id);
  if (!e) notFound();
  const s = eventStats(e.id);
  const bookings = bookingsForEvent(e.id).slice().sort((a, b) => b.bookedOn.localeCompare(a.bookedOn));
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  return (
    <div className="space-y-6">
      <PageHeader crumbs={[{ href: "/admin/events", label: "Events" }]} title={e.title} description={`${day(e.date)} at ${e.venue}.`} />
      <Tabs base={`/admin/events/${e.id}`} current={tab} tabs={[{ id: "overview", label: "Overview" }, { id: "bookings", label: "Bookings", count: bookings.length }, { id: "checkin", label: "Check-in", count: s.checkedIn }]} />

      {tab === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Places booked" value={`${s.confirmed} / ${e.capacity}`} hint={`${pct(s.confirmed, e.capacity)} full`} tone="blue" />
            <StatCard label="To review or pay" value={s.applied + s.awaiting} hint={`${s.applied} applications · ${s.awaiting} awaiting payment`} tone={s.applied + s.awaiting ? "gold" : "default"} />
            <StatCard label="Income" value={mwk(s.income)} hint={`${s.cancelled} cancelled bookings`} tone="green" />
            <StatCard label="Checked in" value={s.checkedIn} hint={e.status === "past" ? `${pct(s.checkedIn, s.confirmed)} of confirmed came` : "Opens on the day"} />
          </div>
          <Panel title="Details">
            <p className="text-sm text-foreground/80">{e.summary}</p>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              {[["Starts", new Date(e.date).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Blantyre" })], ["Ends", new Date(e.endTime).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" })], ["Registration closes", day(e.deadline)],
                ["Member price", e.priceMember ? mwk(e.priceMember) : "Free"], ["Non-member price", e.priceNonMember ? mwk(e.priceNonMember) : "Free"], ["Who can come", e.membersOnly ? "Members only" : "Everyone"]].map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
          </Panel>
        </>
      )}

      {tab === "bookings" && (
        <>
          <div className="flex justify-end"><span className={`${btn.outline} opacity-60`} title="Arrives with the API (EVT-08)"><Download className="size-4" aria-hidden="true" /> Export attendees (soon)</span></div>
          <DataTable caption="Bookings" head={["Name", "Reg. number", "Booked", "Price", "Status", "Ticket"]} minWidth={720}
            empty={bookings.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No bookings yet.</p> : undefined}>
            {bookings.map((b) => { const u = userById(b.userId)!; return (
              <tr key={b.id}><td className="p-3 font-semibold">{u.name}</td><td className="p-3 font-mono text-xs">{u.regNo ?? "None"}</td><td className="p-3">{day(b.bookedOn)}</td><td className="p-3">{b.price ? mwk(b.price) : "Free"}</td><td className="p-3">{BOOKING[b.status]}</td><td className="p-3 font-mono text-xs">{b.ticketRef ?? "None"}</td></tr>); })}
          </DataTable>
        </>
      )}

      {tab === "checkin" && (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <Panel title="Live count" icon={<ScanLine className="size-5 text-primary" aria-hidden="true" />}>
            <p className="font-display text-6xl font-extrabold tabular-nums">{s.checkedIn}<span className="text-2xl text-muted-foreground"> / {s.confirmed}</span></p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface" aria-hidden="true"><div className="dash-bar h-full rounded-full bg-emerald-600" style={{ width: pct(s.checkedIn, s.confirmed) }} /></div>
            <p className="mt-3 text-sm text-muted-foreground">Staff scan tickets with the COSISS scanner app; the count updates here. Manual check-in by name arrives with the API (TKT-06).</p>
          </Panel>
          <DataTable caption="Check-ins" head={["Name", "Ticket", "Checked in"]} minWidth={420}>
            {confirmed.map((b) => <tr key={b.id}><td className="p-3 font-semibold">{userById(b.userId)!.name}</td><td className="p-3 font-mono text-xs">{b.ticketRef}</td><td className="p-3">{b.checkedIn ? <Pill tone="green">Checked in</Pill> : <Pill>Not yet</Pill>}</td></tr>)}
          </DataTable>
        </div>
      )}
    </div>
  );
}
