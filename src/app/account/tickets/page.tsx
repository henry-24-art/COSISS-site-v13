import { CalendarPlus, Ticket } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { bookingsFor, eventById } from "../../../lib/demo/db";
import { day, mwk } from "../../../lib/format";
import { EmptyState, PageHeader, Pill, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { PseudoQr } from "../../../components/portal/pseudo-qr";
import Link from "next/link";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** My tickets (EVT-09, TKT-01): each confirmed ticket with its QR code, plus applications and past events. */
export default async function TicketsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account/tickets");
  const sp = await searchParams;
  const list = bookingsFor(me.id).filter((b) => b.status !== "cancelled").map((b) => ({ b, e: eventById(b.eventId)! })).sort((a, z) => a.e.date.localeCompare(z.e.date));
  const upcoming = list.filter(({ e }) => e.status !== "past");
  const past = list.filter(({ e }) => e.status === "past");

  return (
    <div className="space-y-6">
      {sp.done === "booked" && <Notice tone="success" title="You're booked. Your ticket is below.">Show the code at the door. We also emailed it to you (prototype: no email is sent).</Notice>}
      {sp.done === "applied" && <Notice tone="success" title="Application sent.">The organisers will review it. If you are accepted you get a ticket, or a link to pay for one.</Notice>}
      <PageHeader eyebrow="Events" title="My tickets" description="Show the code at the door. Staff scan it with the COSISS scanner app." />
      {upcoming.length === 0 ? (
        <EmptyState icon={<Ticket className="size-8" aria-hidden="true" />} title="No upcoming tickets">
          <Link href="/account/events" className="font-semibold text-primary hover:underline">Browse upcoming events</Link>
        </EmptyState>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {upcoming.map(({ b, e }) => (
            <li key={b.id} className="ticket flex overflow-hidden rounded-2xl border bg-card">
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-primary">{day(e.date)} · {new Date(e.date).toLocaleTimeString("en-GB", { timeStyle: "short", timeZone: "Africa/Blantyre" })}</p>
                <h2 className="mt-1 font-display text-xl font-extrabold leading-tight">{e.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{e.venue}</p>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-sm">
                  {b.status === "confirmed" ? <Pill tone="green">Confirmed</Pill> : b.status === "applied" ? <Pill tone="blue">Application under review</Pill> : <Pill tone="amber">Awaiting payment</Pill>}
                  <span className="text-muted-foreground">{b.price ? mwk(b.price) : "Free"}</span>
                </div>
                <button type="button" disabled title="Calendar files arrive in Phase 2 (EVT-10)" className={`${btn.outline} mt-4 h-9 w-fit`}><CalendarPlus className="size-4" aria-hidden="true" /> Add to calendar</button>
              </div>
              <div className="grid w-40 shrink-0 place-items-center border-l-2 border-dashed bg-surface/60 p-4 text-center">
                {b.ticketRef ? (<div><PseudoQr value={b.ticketRef} size={112} /><p className="mt-2 font-mono text-xs">{b.ticketRef}</p></div>) : <p className="text-xs text-muted-foreground">Your code appears once you are accepted.</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past"><h2 id="past" className="font-bold">Past events</h2>
          <ul className="mt-3 divide-y rounded-2xl border bg-card px-5">{past.map(({ b, e }) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{e.title}</p><p className="text-muted-foreground">{day(e.date)}</p></div>{b.checkedIn ? <Pill tone="green">Attended</Pill> : <Pill>Not checked in</Pill>}</li>))}</ul>
        </section>
      )}
    </div>
  );
}
