import Link from "next/link";
import { requireUser } from "../../lib/auth/dal";
import { MEMBERSHIP_FEE, MEMBERSHIP_YEAR, bookingsFor, eventById, invoicesFor, memberLike, outstandingFor, profileGaps, userById } from "../../lib/data/db";
import { activeAnnouncements, latestNews, localNow, mediaById, upcomingDates, upcomingEvents } from "../../lib/content/store";
import { DATE_KINDS, NEWS_CATEGORIES, mediaUrl } from "../../lib/content/types";
import { day, daysUntil, mwk, shortDay } from "../../lib/format";
import { DateTile, EmptyState, PageHeader, Panel, PanelLink, StatCard, btn } from "../../components/dash/ui";
import { MembershipCard } from "../../components/portal/membership-card";
import { Notice } from "../../components/portal/notice";
import { StatusBadge } from "../../components/portal/status-badge";
import { HowToPay } from "../../components/portal/how-to-pay";
import { applyMembership, resendVerification } from "./actions";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Member dashboard (POR-01, POR-02, REN-03 to REN-05). Only two kinds of thing appear here: the member's own records,
 *  and what the executive has published from the admin console. Nothing is filled in for show. */
export default async function AccountPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account");
  const sp = await searchParams;
  const u = userById(me.id)!;
  const now = localNow();
  const state = u.membership.state;
  const owing = outstandingFor(u.id);
  const due = owing[0];
  const gaps = profileGaps(u);
  const member = memberLike(state);
  const tickets = bookingsFor(u.id)
    .filter((b) => b.status !== "cancelled")
    .map((b) => ({ b, e: eventById(b.eventId) }))
    .filter((x): x is { b: typeof x.b; e: NonNullable<typeof x.e> } => !!x.e && x.e.endTime >= now)
    .sort((a, z) => a.e.date.localeCompare(z.e.date));
  const events = upcomingEvents(now).slice(0, 4);
  const dates = upcomingDates(true, now).slice(0, 5);
  const news = latestNews(3);
  const notices = activeAnnouncements(true, now).slice(0, 4);
  const paidYears = invoicesFor(u.id).filter((i) => i.status === "paid" && i.kind === "membership").length;
  const first = u.name.split(" ")[0];

  const intro: Record<typeof state, string> = {
    active: "Your membership is active.",
    renewal_due: "Your renewal invoice is ready. Nothing is locked while you pay it.",
    grace: "Your membership has ended and you are in the grace period.",
    lapsed: "Your membership has lapsed. Renew to come back with the same member number.",
    pending: "One step left: pay your membership invoice.",
    alumni: "Thanks for staying in touch as an alumnus.",
    none: "You have an account. Become a member to unlock member prices and members-only events.",
  };

  return (
    <div className="space-y-10">
      {(sp.done || sp.error || !u.emailVerified || gaps.length > 0) && (
        <div className="space-y-3">
          {sp.done === "verified" && <Notice tone="success" title="Email verified. Thank you." />}
          {sp.done === "link-sent" && <Notice tone="success" title="We sent a new link.">Check {u.email}. It works once and expires after 24 hours.</Notice>}
          {sp.error === "link-expired" && <Notice tone="warning" title="That link has expired or was already used.">Send yourself a new one below.</Notice>}
          {sp.error === "verify-email" && <Notice tone="warning" title="Verify your email first" />}
          {!u.emailVerified && (
            <Notice tone="warning" title="Verify your email address" action={<form action={resendVerification}><button className={btn.outline}>Send a new link</button></form>}>
              We emailed a link to <strong>{u.email}</strong>. You need a verified email before you can book events.
            </Notice>
          )}
          {gaps.length > 0 && (
            <Notice tone="warning" title="Finish your profile" action={<Link href="/account/profile" className={btn.dark}>Finish profile</Link>}>
              Still missing: {gaps.join(", ")}.
            </Notice>
          )}
        </div>
      )}

      <PageHeader title={`Welcome, ${first}`} description={intro[state]} />

      {notices.length > 0 && (
        <section aria-labelledby="ann" className="border-l-[3px] border-accent pl-5">
          <h2 id="ann" className="text-sm font-bold text-primary">Announcements</h2>
          <ul className="mt-2 space-y-4">
            {notices.map((a) => (
              <li key={a.id}>
                <p className="font-semibold">{a.title}</p>
                <p className="max-w-prose whitespace-pre-line text-foreground/85">{a.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{a.publishedAt ? day(a.publishedAt) : ""}, {a.author}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="mem" className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <h2 id="mem" className="sr-only">Membership</h2>
          <div className="flex flex-wrap items-center gap-3"><StatusBadge state={state} /><span className="text-sm text-muted-foreground">Membership {MEMBERSHIP_YEAR.label}</span></div>
          <MembershipLine state={state} validUntil={u.membership.validUntil} due={due?.due} />
          <div className="mt-6 flex flex-wrap gap-2">
            {state === "none" && <form action={applyMembership}><button className={btn.gold}>Apply for membership, {mwk(MEMBERSHIP_FEE)}</button></form>}
            <Link href="/account/invoices" className={btn.outline}>Invoices and receipts</Link>
          </div>
          {due && <div className="mt-6"><HowToPay invoice={due.number} amount={due.amount} /></div>}
        </div>
        <MembershipCard name={u.name} regNo={u.regNo} number={u.membership.number} programme={u.programme} validUntil={member ? u.membership.validUntil : undefined} active={member} />
      </section>

      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
        <StatCard label="You owe" value={mwk(owing.reduce((s, i) => s + i.amount, 0))} hint={due ? `Due ${day(due.due)}` : "Nothing outstanding"} tone={due ? "gold" : "default"} href="/account/invoices" />
        <StatCard label="Upcoming tickets" value={tickets.length} hint={tickets[0] ? `Next on ${shortDay(tickets[0].e.date)}` : "None booked"} href="/account/tickets" />
        <StatCard label="Paid membership years" value={paidYears} hint={u.membership.since ? `Member since ${u.membership.since}` : "Not a member yet"} />
      </div>

      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
        <Panel title="Coming up" action={events.length > 0 && <PanelLink href="/account/events">All events</PanelLink>}>
          {events.length === 0 ? (
            <EmptyState title="No events announced yet.">When the executive publishes an event, it appears here and you can book it.</EmptyState>
          ) : (
            <ul className="divide-y">
              {events.map((e) => (
                <li key={e.id} className="flex items-center gap-4 py-3">
                  <DateTile date={e.date} />
                  <div className="min-w-0 flex-1">
                    <Link href="/account/events" className="font-semibold hover:text-primary">{e.title}</Link>
                    <p className="truncate text-sm text-muted-foreground">{e.venue}</p>
                  </div>
                  {tickets.some((t) => t.e.id === e.id) && <span className="text-sm font-semibold text-primary">Booked</span>}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Key dates" action={dates.length > 0 && <PanelLink href="/account/calendar">Calendar</PanelLink>}>
          {dates.length === 0 ? (
            <EmptyState title="No dates published yet.">Exams, breaks, meetings and deadlines show here once they are added.</EmptyState>
          ) : (
            <ul className="divide-y">
              {dates.map((d) => (
                <li key={d.id} className="grid grid-cols-[5.5rem_1fr] gap-3 py-3 text-sm">
                  <span className="font-semibold tabular-nums text-primary">{shortDay(d.date)}{d.endDate && d.endDate !== d.date ? ` to ${shortDay(d.endDate)}` : ""}</span>
                  <span><span className="font-semibold">{d.title}</span><span className="block text-muted-foreground">{DATE_KINDS[d.kind]}</span></span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="News from COSISS">
        {news.length === 0 ? (
          <EmptyState title="Nothing posted yet.">Articles the executive publishes appear here and on the website.</EmptyState>
        ) : (
          <ul className="grid gap-8 md:grid-cols-3">
            {news.map((n) => {
              const cover = mediaById(n.coverId);
              return (
                <li key={n.id}>
                  <Link href={`/news/${n.slug}`} className="group block">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(cover.id, "small")} alt={cover.alt} width={cover.width} height={cover.height} loading="lazy" className="aspect-[16/10] w-full object-cover" />
                    )}
                    <p className="mt-3 text-sm text-muted-foreground">{NEWS_CATEGORIES[n.category]}, {n.publishedAt ? day(n.publishedAt) : ""}</p>
                    <h3 className="mt-1 font-display text-lg font-extrabold leading-snug group-hover:text-primary">{n.title}</h3>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function MembershipLine({ state, validUntil, due }: { state: string; validUntil?: string; due?: string }) {
  const text =
    state === "active" && validUntil ? `Valid until ${day(validUntil)}, ${daysUntil(validUntil)} days from now. Member prices and members-only events are open to you.`
    : state === "renewal_due" && validUntil ? `Your membership ends on ${day(validUntil)}. Pay the renewal to carry on without a break.`
    : state === "grace" && validUntil ? `Ended ${day(validUntil)}. Members-only features are locked until the renewal is paid.`
    : state === "lapsed" ? "Paying your renewal invoice brings your membership back with the same member number."
    : state === "pending" && due ? `Your invoice is due ${day(due)}. Your membership starts as soon as it is paid.`
    : state === "alumni" ? "Alumni keep their history and can come to alumni events."
    : `Membership costs ${mwk(MEMBERSHIP_FEE)} for ${MEMBERSHIP_YEAR.label} and runs until ${day(MEMBERSHIP_YEAR.end)}.`;
  return <p className="mt-4 max-w-prose font-display text-[1.35rem] leading-snug">{text}</p>;
}
