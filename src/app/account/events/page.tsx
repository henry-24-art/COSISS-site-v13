import { CalendarDays, Clock, Lock, MapPin, Users } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { bookingsFor, db, eventStats, isLocked, priceFor, userById } from "../../../lib/demo/db";
import { day, mwk } from "../../../lib/format";
import { DateTile, PageHeader, Pill, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { bookEventAction } from "../actions";
import Link from "next/link";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Upcoming events with the right price for me (EVT-03, REN-04): member price when active, otherwise the non-member price;
 *  members-only events are locked with an invitation to pay. */
export default async function EventsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account/events");
  const sp = await searchParams;
  const u = userById(me.id)!;
  const locked = isLocked(u.membership.state);
  const mine = bookingsFor(u.id).filter((b) => b.status !== "cancelled");
  const events = db.events.filter((e) => e.status === "published").sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      {sp.error === "locked" && <Notice tone="lock" title="This event is for members" action={<Link href="/account/invoices?unlock=events" className={btn.gold}>Pay to unlock</Link>}>Pay your membership invoice and you can book it straight away.</Notice>}
      {sp.error === "closed" && <Notice tone="warning" title="Registration for that event is closed or full." />}
      {sp.error === "verify-email" && <Notice tone="warning" title="Verify your email before booking">Use the button on your dashboard.</Notice>}
      <PageHeader eyebrow="Events" title="Upcoming events" description={locked ? "You see non-member prices until your membership is paid." : "You get member prices on every event."} />
      <ul className="grid gap-5 md:grid-cols-2">
        {events.map((e) => {
          const s = eventStats(e.id);
          const price = priceFor(e, u.membership.state);
          const booking = mine.find((b) => b.eventId === e.id);
          const full = s.confirmed >= e.capacity;
          const blocked = e.membersOnly && locked;
          return (
            <li key={e.id} className="flex flex-col rounded-2xl border bg-card p-5">
              <div className="flex items-start gap-4">
                <DateTile date={e.date} />
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-extrabold leading-tight">{e.title}</h2>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {e.membersOnly && <Pill tone="gold"><Lock className="size-3" aria-hidden="true" /> Members only</Pill>}
                    {e.mode === "apply" && <Pill tone="blue">Apply to attend</Pill>}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm text-foreground/80">{e.summary}</p>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><Clock className="size-4" aria-hidden="true" /> {new Date(e.date).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Blantyre" })}</li>
                <li className="flex items-center gap-2"><MapPin className="size-4" aria-hidden="true" /> {e.venue}</li>
                <li className="flex items-center gap-2"><Users className="size-4" aria-hidden="true" /> {Math.max(0, e.capacity - s.confirmed)} of {e.capacity} places left · book by {day(e.deadline)}</li>
              </ul>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                <div className="text-sm">
                  <p className="font-display text-xl font-extrabold">{price ? mwk(price) : "Free"}</p>
                  {(e.priceMember ?? 0) !== (e.priceNonMember ?? 0) && <p className="text-xs text-muted-foreground">Members {e.priceMember ? mwk(e.priceMember) : "free"} · others {e.priceNonMember ? mwk(e.priceNonMember) : "free"}</p>}
                </div>
                {booking ? <Link href="/account/tickets" className={btn.outline}>{booking.status === "applied" ? "Application sent" : "View ticket"}</Link>
                  : blocked ? <Link href="/account/invoices?unlock=events" className={btn.gold}><Lock className="size-4" aria-hidden="true" /> Pay to unlock</Link>
                  : full ? <span className={`${btn.outline} opacity-60`}>Full</span>
                  : <form action={bookEventAction.bind(null, e.id)}><button className={btn.gold}><CalendarDays className="size-4" aria-hidden="true" /> {e.mode === "apply" ? "Apply" : price ? `Book and pay ${mwk(price)}` : "Book free place"}</button></form>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Prototype: paid bookings record a demo payment. Real tickets are paid through PayChangu and arrive by email with a signed QR code.</p>
    </div>
  );
}
