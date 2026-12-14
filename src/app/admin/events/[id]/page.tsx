import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/dal";
import { bookingsForEvent, eventById, eventStats, userById } from "../../../../lib/data/db";
import { content, mediaById } from "../../../../lib/content/store";
import { mediaUrl } from "../../../../lib/content/types";
import { day, mwk, pct, toDate } from "../../../../lib/format";
import { DataTable, PageHeader, Panel, Pill, StatCard, Tabs, btn } from "../../../../components/dash/ui";
import { PageSkeleton } from "../../../../components/portal/skeleton";
import { Notice } from "../../../../components/portal/notice";
import { EventForm } from "../../../../components/admin/content-forms";
import { deleteEventAction, eventStatusAction, saveEventAction } from "../../content-actions";
import { recordTicketPaymentAction } from "../../actions";
import "../../../../components/events/events-brand.css";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; done?: string; error?: string }> };
export default function EventDetail(props: Props) {
  return <Suspense fallback={<PageSkeleton />}><Detail {...props} /></Suspense>;
}

const BOOKING = { confirmed: <Pill tone="green">Confirmed</Pill>, awaiting_payment: <Pill tone="amber">Awaiting payment</Pill>, applied: <Pill tone="blue">Applied</Pill>, waitlisted: <Pill>Waitlisted</Pill>, cancelled: <Pill tone="red">Cancelled</Pill> };
const STATUS = { published: <Pill tone="green">Published</Pill>, draft: <Pill>Draft</Pill>, cancelled: <Pill tone="red">Cancelled</Pill>, past: <Pill tone="blue">Finished</Pill> };

/** Event admin page (EVT-07, EVT-17): Overview | Edit | Bookings | Check-in. */
async function Detail({ params, searchParams }: Props) {
  const admin = await requireAdmin("/admin/events", "events.manage");
  const { id } = await params;
  const sp = await searchParams;
  const tab = sp.tab ?? "overview";
  const e = eventById(id);
  if (!e) notFound();
  const s = eventStats(e.id);
  const bookings = bookingsForEvent(e.id).slice().sort((a, b) => b.bookedOn.localeCompare(a.bookedOn));
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const banner = mediaById(e.bannerId);
  const canRecord = admin.permissions.includes("payments.record");
  return (
    <div className="events-brand space-y-8">
      {sp.done === "published" && <Notice tone="success" title="Published. It is on the website, the calendar and the member portal." />}
      {sp.done === "draft" && <Notice tone="info" title="Moved back to draft. Only staff can see it." />}
      {sp.done === "cancelled" && <Notice tone="warning" title="Event cancelled. Its tickets are no longer valid." />}
      {sp.done === "ticket-paid" && <Notice tone="success" title="Payment recorded. The ticket is issued." />}
      {sp.error === "has-bookings" && <Notice tone="warning" title="This event has bookings, so it can't be deleted.">Cancel it instead; that keeps the record.</Notice>}
      <PageHeader crumbs={[{ href: "/admin/events", label: "Events" }]} title={e.title} description={`${day(e.date)} at ${e.venue}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2">{STATUS[e.status]}</span>
            {e.status !== "published" && e.status !== "cancelled" && <form action={eventStatusAction.bind(null, e.id, "published")}><button className={btn.gold}>Publish</button></form>}
            {e.status === "published" && <form action={eventStatusAction.bind(null, e.id, "draft")}><button className={btn.outline}>Unpublish</button></form>}
            {e.status !== "cancelled" && bookings.length > 0 && <form action={eventStatusAction.bind(null, e.id, "cancelled")}><button className={btn.outline}>Cancel event</button></form>}
            {bookings.length === 0 && <form action={deleteEventAction.bind(null, e.id)}><button className={btn.outline}>Delete</button></form>}
          </div>
        } />
      <Tabs base={`/admin/events/${e.id}`} current={tab} tabs={[{ id: "overview", label: "Overview" }, { id: "edit", label: "Edit" }, { id: "bookings", label: "Bookings", count: bookings.length }, { id: "checkin", label: "Check-in", count: s.checkedIn }]} />

      {tab === "overview" && (
        <>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Places booked" value={`${s.confirmed} of ${e.capacity}`} hint={`${pct(s.confirmed, e.capacity)} full`} />
            <StatCard label="To review or pay" value={s.applied + s.awaiting} hint={`${s.applied} applications, ${s.awaiting} awaiting payment`} tone={s.applied + s.awaiting ? "gold" : "default"} />
            <StatCard label="Income" value={mwk(s.income)} hint={`${s.cancelled} cancelled`} />
            <StatCard label="Checked in" value={s.checkedIn} hint="Counted at the door" />
          </div>
          <Panel title="Details">
            <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
              <div>
                <p className="max-w-prose whitespace-pre-line text-foreground/85">{e.description || e.summary}</p>
                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                  {[["Starts", toDate(e.date).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Blantyre" })], ["Ends", toDate(e.endTime).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" })], ["Registration closes", day(e.deadline)],
                    ["Member price", e.priceMember ? mwk(e.priceMember) : "Free"], ["Non-member price", e.priceNonMember ? mwk(e.priceNonMember) : "Free"], ["Who can come", e.membersOnly ? "Members only" : "Everyone"]].map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
                </dl>
              </div>
              {banner && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(banner.id, "small")} alt={banner.alt} className="aspect-[4/3] w-full object-cover" />
              )}
            </div>
          </Panel>
        </>
      )}

      {tab === "edit" && <EventForm action={saveEventAction.bind(null, e.id)} media={content().media} event={e} />}

      {tab === "bookings" && (
        <DataTable caption="Bookings" head={["Name", "Reg. number", "Booked", "Price", "Status", "Ticket"]} minWidth={760}
          empty={bookings.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No bookings yet.</p> : undefined}>
          {bookings.map((b) => { const u = userById(b.userId)!; return (
            <tr key={b.id}>
              <td className="p-3 font-semibold">{u.name}</td><td className="p-3 text-xs">{u.regNo ?? "None"}</td><td className="p-3">{day(b.bookedOn)}</td><td className="p-3">{b.price ? mwk(b.price) : "Free"}</td>
              <td className="p-3">{BOOKING[b.status]}</td>
              <td className="p-3 text-xs">{b.ticketRef ?? (b.status === "awaiting_payment" && canRecord ? (
                <form action={recordTicketPaymentAction.bind(null, b.id)} className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`ch-${b.id}`}>Paid by</label>
                  <select id={`ch-${b.id}`} name="channel" className="h-9 rounded-md border bg-background px-2 text-sm"><option>Cash</option><option>Bank</option></select>
                  <button className={`${btn.dark} h-9`}>Record payment</button>
                </form>
              ) : "None")}</td>
            </tr>); })}
        </DataTable>
      )}

      {tab === "checkin" && (
        <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
          <Panel title="Count">
            <p className="font-display text-6xl font-extrabold tabular-nums">{s.checkedIn}<span className="text-2xl text-muted-foreground"> of {s.confirmed}</span></p>
            <div className="mt-3 h-1.5 overflow-hidden bg-surface" aria-hidden="true"><div className="dash-bar h-full bg-primary" style={{ width: pct(s.checkedIn, s.confirmed) }} /></div>
          </Panel>
          <DataTable caption="Check-ins" head={["Name", "Ticket", "Checked in"]} minWidth={420}
            empty={confirmed.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No confirmed tickets yet.</p> : undefined}>
            {confirmed.map((b) => <tr key={b.id}><td className="p-3 font-semibold">{userById(b.userId)!.name}</td><td className="p-3 text-xs">{b.ticketRef}</td><td className="p-3">{b.checkedIn ? <Pill tone="green">Checked in</Pill> : <Pill>Not yet</Pill>}</td></tr>)}
          </DataTable>
        </div>
      )}
    </div>
  );
}
