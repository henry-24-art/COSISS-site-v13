import Link from "next/link";
import { BadgeCheck, CalendarDays, CreditCard, Gift, Lock, Mail, Megaphone, Receipt, Sparkles, Ticket, UserRoundPen } from "lucide-react";
import { requireUser } from "../../lib/auth/dal";
import { ANNOUNCEMENTS, SPOTLIGHTS } from "../../lib/auth/sample-data";
import { MEMBERSHIP_FEE, MEMBERSHIP_YEAR, bookingsFor, db, eventById, invoicesFor, isLocked, memberLike, outstandingFor, priceFor, profileGaps, userById } from "../../lib/demo/db";
import { day, daysUntil, mwk, shortDay } from "../../lib/format";
import { DateTile, PageHeader, Panel, PanelLink, Pill, StatCard, btn } from "../../components/dash/ui";
import { MembershipCard } from "../../components/portal/membership-card";
import { Notice } from "../../components/portal/notice";
import { StatusBadge } from "../../components/portal/status-badge";
import { applyMembership, payInvoice, verifyEmail } from "./actions";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Member dashboard (POR-01, POR-02, REN-03 to REN-05): what state my membership is in, what I need to do, and what's next. */
export default async function AccountPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account");
  const sp = await searchParams;
  const u = userById(me.id)!;
  const state = u.membership.state;
  const owing = outstandingFor(u.id);
  const due = owing[0];
  const gaps = profileGaps(u);
  const locked = isLocked(state);
  const myBookings = bookingsFor(u.id).filter((b) => b.status !== "cancelled");
  const upcomingTickets = myBookings.map((b) => ({ b, e: eventById(b.eventId)! })).filter(({ e }) => e.status === "published").sort((a, z) => a.e.date.localeCompare(z.e.date));
  const events = db.events.filter((e) => e.status === "published").sort((a, z) => a.date.localeCompare(z.date));
  const paidInvoices = invoicesFor(u.id).filter((i) => i.status === "paid");
  const first = u.name.split(" ")[0];

  const intro: Record<typeof state, string> = {
    active: "Your membership is active. Here is what's coming up.",
    renewal_due: "Your renewal invoice is ready. Nothing is locked while you pay it.",
    grace: "Your membership has ended and you are in the grace period. Pay to keep your member benefits.",
    lapsed: "Your membership has lapsed. Renew to come back with the same member number.",
    pending: "One step left: pay your membership invoice to become a member.",
    alumni: "Thanks for staying in touch as an alumnus.",
    none: "You have an account. Become a member to unlock everything COSISS offers.",
  };

  return (
    <div className="space-y-6">
      {/* POR-02: unfinished profile or email comes first */}
      {!u.emailVerified && (
        <Notice tone="warning" title="Verify your email address" action={<form action={verifyEmail}><button className={btn.dark}><Mail className="size-4" aria-hidden="true" /> I opened the link (demo)</button></form>}>
          We sent a link to <strong>{u.email}</strong>. You need a verified email before you can pay or book events.
        </Notice>
      )}
      {gaps.length > 0 && (
        <Notice tone="warning" title="Finish your profile" action={<Link href="/account/profile" className={btn.dark}><UserRoundPen className="size-4" aria-hidden="true" /> Finish profile</Link>}>
          Still missing: {gaps.join(", ")}. You can apply for membership once it is complete.
        </Notice>
      )}
      {sp.done === "verified" && <Notice tone="success" title="Email verified. Thank you." />}
      {sp.error === "verify-email" && <Notice tone="warning" title="Verify your email first" />}

      <PageHeader eyebrow="Dashboard" title={`Welcome, ${first}`} description={intro[state]} />

      {/* Membership state + card */}
      <section aria-labelledby="mem" className="grid gap-5 rounded-3xl border bg-card p-5 sm:p-7 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <h2 id="mem" className="text-sm font-semibold text-muted-foreground">Membership {MEMBERSHIP_YEAR.label}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3"><StatusBadge state={state} />{u.membership.number && <span className="font-mono text-sm">{u.membership.number}</span>}</div>
          <MembershipLine state={state} validUntil={u.membership.validUntil} due={due?.due} />
          <div className="mt-5 flex flex-wrap gap-2">
            {due && (
              <form action={payInvoice.bind(null, due.number)}>
                <input type="hidden" name="channel" value="Airtel Money" />
                <button className={btn.gold}><CreditCard className="size-4" aria-hidden="true" /> {state === "renewal_due" ? "Pay renewal" : state === "lapsed" ? "Renew now" : "Pay invoice"} {mwk(due.amount)}</button>
              </form>
            )}
            {state === "none" && (
              <form action={applyMembership}><button className={btn.gold}><BadgeCheck className="size-4" aria-hidden="true" /> Apply for membership ({mwk(MEMBERSHIP_FEE)})</button></form>
            )}
            <Link href="/account/invoices" className={btn.outline}><Receipt className="size-4" aria-hidden="true" /> Invoices and receipts</Link>
          </div>
          {due && <p className="mt-3 text-xs text-muted-foreground">Prototype: the pay button records a demo Airtel Money payment. Real payments go through PayChangu.</p>}
        </div>
        <MembershipCard name={u.name} regNo={u.regNo} number={u.membership.number} programme={u.programme} validUntil={memberLike(state) ? u.membership.validUntil : undefined} active={memberLike(state)} />
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="You owe" value={mwk(owing.reduce((s, i) => s + i.amount, 0))} hint={due ? `Due ${day(due.due)}` : "Nothing outstanding"} icon={<Receipt className="size-4" aria-hidden="true" />} tone={due ? "gold" : "default"} href="/account/invoices" />
        <StatCard label="Upcoming tickets" value={upcomingTickets.filter(({ b }) => b.status === "confirmed").length} hint={upcomingTickets[0] ? `Next: ${shortDay(upcomingTickets[0].e.date)}` : "None booked yet"} icon={<Ticket className="size-4" aria-hidden="true" />} href="/account/tickets" />
        <StatCard label="Member since" value={u.membership.since ?? "Not yet"} hint={`${paidInvoices.length} paid ${paidInvoices.length === 1 ? "year" : "years"}`} icon={<Sparkles className="size-4" aria-hidden="true" />} />
        <StatCard label="Member benefits" value={locked ? "Locked" : "Open"} hint={locked ? "Pay your invoice to unlock" : "Member prices and events"} icon={locked ? <Lock className="size-4" aria-hidden="true" /> : <Gift className="size-4" aria-hidden="true" />} tone={locked ? "gold" : "green"} href="/account/benefits" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Upcoming events" icon={<CalendarDays className="size-5 text-primary" aria-hidden="true" />} action={<PanelLink href="/account/events">All events</PanelLink>}>
          <ul className="divide-y">
            {events.slice(0, 4).map((e) => {
              const booked = myBookings.some((b) => b.eventId === e.id);
              const price = priceFor(e, state);
              return (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <DateTile date={e.date} />
                    <div className="min-w-0"><p className="truncate font-semibold">{e.title}</p><p className="truncate text-muted-foreground">{e.venue}</p></div>
                  </div>
                  <div className="shrink-0 text-right">
                    {booked ? <Pill tone="green">Booked</Pill> : e.membersOnly && locked ? <Pill tone="gold"><Lock className="size-3" aria-hidden="true" /> Members</Pill> : <span className="font-semibold">{price ? mwk(price) : "Free"}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="My tickets" icon={<Ticket className="size-5 text-primary" aria-hidden="true" />} action={<PanelLink href="/account/tickets">Show tickets</PanelLink>}>
          {upcomingTickets.length === 0 ? <p className="text-sm text-muted-foreground">No tickets yet. Book an event and your ticket appears here.</p> : (
            <ul className="divide-y">{upcomingTickets.slice(0, 4).map(({ b, e }) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0"><p className="truncate font-semibold">{e.title}</p><p className="text-muted-foreground">{day(e.date)}{b.ticketRef && <> · <span className="font-mono">{b.ticketRef}</span></>}</p></div>
                {b.status === "confirmed" ? <Pill tone="green">Confirmed</Pill> : b.status === "applied" ? <Pill tone="blue">Applied</Pill> : <Pill tone="amber">Awaiting payment</Pill>}
              </li>))}</ul>
          )}
        </Panel>

        <Panel title="Announcements" icon={<Megaphone className="size-5 text-primary" aria-hidden="true" />}>
          <ul className="divide-y">{ANNOUNCEMENTS.map((a) => (
            <li key={a.id} className="py-3 text-sm"><p className="font-semibold">{a.title}</p><p className="text-muted-foreground">{a.body}</p><p className="mt-1 text-xs text-muted-foreground">{day(a.date)}</p></li>))}</ul>
        </Panel>

        <Panel title="Spotlight" icon={<Sparkles className="size-5 text-accent" aria-hidden="true" />}>
          <ul className="grid gap-3 sm:grid-cols-2">{SPOTLIGHTS.map((s) => (
            <li key={s.id} className="rounded-xl border bg-[#fffaf0] p-4 text-sm">
              <div className="grid size-10 place-items-center rounded-full bg-primary font-bold text-primary-foreground" aria-hidden="true">{s.name.split(" ").map((p) => p[0]).join("")}</div>
              <p className="mt-3 font-semibold">{s.name}</p><p className="text-xs font-semibold text-primary">{s.title}</p><p className="mt-1 text-muted-foreground">{s.note}</p>
            </li>))}</ul>
        </Panel>
      </div>
    </div>
  );
}

function MembershipLine({ state, validUntil, due }: { state: string; validUntil?: string; due?: string }) {
  const text =
    state === "active" && validUntil ? `Valid until ${day(validUntil)} (${daysUntil(validUntil)} days left). Member prices and members-only events are open to you.`
    : state === "renewal_due" && validUntil ? `Your membership ends on ${day(validUntil)}. Pay the renewal to carry on without a break.`
    : state === "grace" && validUntil ? `Ended ${day(validUntil)}. Grace period: ${Math.max(0, daysUntil(new Date(new Date(validUntil).getTime() + 30 * 86_400_000).toISOString().slice(0, 10)))} days left before it lapses. Member-only features are locked.`
    : state === "lapsed" ? "Paying your renewal invoice brings your membership back with the same member number."
    : state === "pending" && due ? `Your first invoice is due ${day(due)}. Your membership starts the moment it is paid.`
    : state === "alumni" ? "Alumni keep their history and can come to alumni events."
    : `Membership costs ${mwk(MEMBERSHIP_FEE)} for the ${MEMBERSHIP_YEAR.label} academic year and runs until ${day(MEMBERSHIP_YEAR.end)}.`;
  return <p className="mt-3 max-w-prose text-sm text-foreground/80">{text}</p>;
}
