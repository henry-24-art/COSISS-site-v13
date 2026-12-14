import { requireUser } from "../../../lib/auth/dal";
import { bookingsFor, eventById } from "../../../lib/data/db";
import { day, mwk } from "../../../lib/format";
import { EmptyState, PageHeader, Pill } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { QrCode } from "../../../components/portal/qr-code";
import { localNow } from "../../../lib/content/store";
import Link from "next/link";
import "../../../components/events/events-brand.css";
type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** My tickets (EVT-09, TKT-01): each confirmed ticket with its QR code, plus applications and past events. */
export default async function TicketsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account/tickets");
  const sp = await searchParams;
  const now = localNow();
  const list = bookingsFor(me.id).filter((b) => b.status !== "cancelled").flatMap((b) => { const e = eventById(b.eventId); return e ? [{ b, e }] : []; }).sort((a, z) => a.e.date.localeCompare(z.e.date));
  const upcoming = list.filter(({ e }) => e.endTime >= now && e.status !== "past");
  const past = list.filter(({ e }) => e.endTime < now || e.status === "past");

  return (
    <div className="events-brand space-y-6">
      {sp.done === "booked" && <Notice tone="success" title="You're booked. Your ticket is below.">Show the code at the door.</Notice>}
      {sp.done === "reserved" && <Notice tone="success" title="Your place is reserved.">Pay the Treasurer the ticket price and your code appears here once they record it.</Notice>}
      {sp.done === "applied" && <Notice tone="success" title="Application sent.">The organisers will review it. If you are accepted you get a ticket, or a link to pay for one.</Notice>}
      <PageHeader title="My tickets" description="Show the code at the door. Each code works once." />
      {upcoming.length === 0 ? (
        <EmptyState title="No upcoming tickets.">
          <Link href="/account/events" className="font-semibold text-primary hover:underline">Browse upcoming events</Link>
        </EmptyState>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {upcoming.map(({ b, e }) => (
            <li key={b.id} className="ticket flex overflow-hidden border-t-2 border-foreground/80">
              <div className="flex flex-1 flex-col py-4 pr-4">
                <p className="text-sm font-semibold text-primary">{day(e.date)}, {e.date.slice(11, 16)}</p>
                <h2 className="mt-1 font-display text-xl font-extrabold leading-tight">{e.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{e.venue}</p>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-sm">
                  {b.status === "confirmed" ? <Pill tone="green">Confirmed</Pill> : b.status === "applied" ? <Pill tone="blue">Application under review</Pill> : <Pill tone="amber">Awaiting payment</Pill>}
                  <span className="text-muted-foreground">{b.price ? mwk(b.price) : "Free"}</span>
                </div>
              </div>
              <div className="grid w-40 shrink-0 place-items-center border-l border-dashed p-4 text-center">
                {b.ticketRef ? (<div><QrCode value={`COSISS-TICKET:${b.ticketRef}`} size={112} label={`Ticket code ${b.ticketRef}`} /><p className="mt-2 text-xs font-semibold tabular-nums">{b.ticketRef}</p></div>) : <p className="text-xs text-muted-foreground">{b.status === "applied" ? "Your code appears once you are accepted." : "Your code appears once your payment is recorded."}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past" className="border-t pt-4"><h2 id="past" className="font-display text-xl font-extrabold">Past events</h2>
          <ul className="mt-2 divide-y">{past.map(({ b, e }) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{e.title}</p><p className="text-muted-foreground">{day(e.date)}</p></div>{b.checkedIn ? <Pill tone="green">Attended</Pill> : <Pill>Not checked in</Pill>}</li>))}</ul>
        </section>
      )}
    </div>
  );
}
