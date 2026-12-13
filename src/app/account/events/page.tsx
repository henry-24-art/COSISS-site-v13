import Link from "next/link";
import { requireUser } from "../../../lib/auth/dal";
import { bookingsFor, eventStats, isLocked, priceFor, userById } from "../../../lib/data/db";
import { localNow, mediaById, upcomingEvents } from "../../../lib/content/store";
import { mediaUrl } from "../../../lib/content/types";
import { day, mwk, toDate } from "../../../lib/format";
import { EmptyState, PageHeader, Pill, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { bookEventAction } from "../actions";
import "../../../components/events/events-brand.css";
type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Events the executive has published, with the right price for me (EVT-03, REN-04): member price when active,
 *  otherwise the non-member price. Members-only events stay locked until the membership is paid. */
export default async function EventsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account/events");
  const sp = await searchParams;
  const u = userById(me.id)!;
  const locked = isLocked(u.membership.state);
  const mine = bookingsFor(u.id).filter((b) => b.status !== "cancelled");
  const now = localNow();
  const events = upcomingEvents(now);

  return (
    <div className="events-brand space-y-10">
      {sp.error === "locked" && <Notice tone="lock" title="This event is for members" action={<Link href="/account/invoices?unlock=events" className={btn.gold}>See my invoice</Link>}>Once your membership is paid you can book it straight away.</Notice>}
      {sp.error === "closed" && <Notice tone="warning" title="Registration for that event is closed or full." />}
      {sp.error === "verify-email" && <Notice tone="warning" title="Verify your email before booking">Use the link we emailed you, or send a new one from your dashboard.</Notice>}
      <PageHeader title="Events" description={locked ? "You see non-member prices until your membership is paid." : "You get member prices on every event."} />

      {events.length === 0 ? (
        <EmptyState title="No upcoming events yet.">When the executive publishes an event it appears here, and on the <Link href="/account/calendar" className="font-semibold text-primary hover:underline">calendar</Link>.</EmptyState>
      ) : (
        <ul className="space-y-10">
          {events.map((e) => {
            const s = eventStats(e.id);
            const price = priceFor(e, u.membership.state);
            const booking = mine.find((b) => b.eventId === e.id);
            const full = s.confirmed >= e.capacity;
            const closed = e.deadline < now.slice(0, 10);
            const blocked = e.membersOnly && locked;
            const banner = mediaById(e.bannerId);
            const when = toDate(e.date).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Blantyre" });
            return (
              <li key={e.id} className="grid gap-6 border-t-2 border-foreground/80 pt-5 md:grid-cols-[1fr_16rem]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary">{when}</p>
                  <h2 className="mt-1 font-display text-[1.75rem] font-extrabold leading-tight">{e.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{e.venue}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {e.membersOnly && <Pill tone="gold">Members only</Pill>}
                    {e.mode === "apply" && <Pill tone="blue">Apply to attend</Pill>}
                  </div>
                  <p className="mt-4 max-w-prose whitespace-pre-line text-foreground/85">{e.description || e.summary}</p>
                  <p className="mt-4 text-sm text-muted-foreground">{Math.max(0, e.capacity - s.confirmed)} of {e.capacity} places left. Book by {day(e.deadline)}.</p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <div>
                      <p className="font-display text-2xl font-extrabold">{price ? mwk(price) : "Free"}</p>
                      {(e.priceMember ?? 0) !== (e.priceNonMember ?? 0) && <p className="text-xs text-muted-foreground">Members {e.priceMember ? mwk(e.priceMember) : "free"}, others {e.priceNonMember ? mwk(e.priceNonMember) : "free"}</p>}
                    </div>
                    {booking ? <Link href="/account/tickets" className={btn.outline}>{booking.status === "applied" ? "Application sent" : booking.status === "awaiting_payment" ? "Place reserved" : "View ticket"}</Link>
                      : blocked ? <Link href="/account/invoices?unlock=events" className={btn.gold}>Members only: see my invoice</Link>
                      : full ? <span className={`${btn.outline} pointer-events-none opacity-60`}>Full</span>
                      : closed ? <span className={`${btn.outline} pointer-events-none opacity-60`}>Booking closed</span>
                      : <form action={bookEventAction.bind(null, e.id)}><button className={btn.gold}>{e.mode === "apply" ? "Apply" : price ? `Reserve a place, ${mwk(price)}` : "Book a free place"}</button></form>}
                  </div>
                </div>
                {banner && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(banner.id, "small")} alt={banner.alt} width={banner.width} height={banner.height} loading="lazy" className="aspect-[4/3] w-full object-cover md:order-last" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
