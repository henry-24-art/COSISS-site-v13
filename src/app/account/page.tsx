import { CalendarDays, CreditCard, Megaphone, QrCode, Receipt } from "lucide-react";
import { requireUser } from "../../lib/auth/dal";
import { ANNOUNCEMENTS, EVENTS, INVOICES, TICKETS } from "../../lib/auth/sample-data";
import { StatusBadge } from "../../components/portal/status-badge";

const mwk = (n: number) => `MWK ${n.toLocaleString("en-GB")}`;
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { dateStyle: "medium" });

export default async function AccountPage() {
  const user = await requireUser("/account");
  const invoices = INVOICES[user.id] ?? [];
  const owing = invoices.find((i) => i.status === "outstanding");
  const tickets = TICKETS[user.id] ?? [];
  const memberLike = ["active", "renewal_due", "grace"].includes(user.membership.state);

  return (
    <div className="space-y-8">
      <div>
        <p className="label text-primary">Dashboard</p>
        <h1 className="display mt-2 text-4xl sm:text-5xl">Welcome, {user.name.split(" ")[0]}</h1>
      </div>

      {owing && (
        <section aria-labelledby="pay" className="rounded-2xl border-2 border-[#d4a62a] bg-[#fff8e1] p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h2 id="pay" className="flex items-center gap-2 text-lg font-bold"><CreditCard className="size-5" aria-hidden="true" /> Pay your membership invoice to unlock</h2>
            <p className="mt-1 text-sm text-foreground/80">{owing.description} · {mwk(owing.amount)} · due {day(owing.due)}. Members get discounted tickets and members-only events.</p>
          </div>
          <button type="button" disabled className="mt-4 inline-flex h-11 shrink-0 items-center rounded-md bg-foreground px-5 text-sm font-bold text-background opacity-60 sm:mt-0" title="Payments connect when the API is ready">Pay with mobile money (soon)</button>
        </section>
      )}

      <section aria-labelledby="mem" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-background p-5 sm:col-span-2">
          <h2 id="mem" className="label text-muted-foreground">Membership</h2>
          <div className="mt-3 flex flex-wrap items-center gap-3"><StatusBadge state={user.membership.state} />{user.membership.number && <span className="font-mono text-sm">{user.membership.number}</span>}</div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Programme</dt><dd className="font-semibold">{user.programme}</dd></div>
            <div><dt className="text-muted-foreground">Registration number</dt><dd className="font-semibold">{user.regNo ?? "Not added"}</dd></div>
            <div><dt className="text-muted-foreground">Valid until</dt><dd className="font-semibold">{user.membership.validUntil ? day(user.membership.validUntil) : "Not yet active"}</dd></div>
            <div><dt className="text-muted-foreground">Email</dt><dd className="font-semibold">{user.email}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border bg-background p-5">
          <h2 className="label text-muted-foreground">Member card</h2>
          <div className="mt-3 grid aspect-square place-items-center rounded-xl border-2 border-dashed text-center text-sm text-muted-foreground">
            <div><QrCode className="mx-auto size-10" aria-hidden="true" /><p className="mt-2">{memberLike ? "QR card (sample)" : "Unlocks once your membership is active"}</p></div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="inv" className="rounded-2xl border bg-background p-5">
          <h2 id="inv" className="flex items-center gap-2 font-bold"><Receipt className="size-5 text-primary" aria-hidden="true" /> Invoices</h2>
          {invoices.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No invoices yet.</p> : (
            <ul className="mt-3 divide-y">{invoices.map((i) => (
              <li key={i.number} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div><p className="font-semibold">{i.description}</p><p className="font-mono text-xs text-muted-foreground">{i.number}</p></div>
                <div className="text-right"><p className="font-semibold">{mwk(i.amount)}</p><p className={i.status === "paid" ? "text-emerald-700" : "text-amber-800"}>{i.status === "paid" ? `Paid ${day(i.paidOn!)}` : `Due ${day(i.due)}`}</p></div>
              </li>))}</ul>
          )}
        </section>
        <section aria-labelledby="tix" className="rounded-2xl border bg-background p-5">
          <h2 id="tix" className="flex items-center gap-2 font-bold"><QrCode className="size-5 text-primary" aria-hidden="true" /> My tickets</h2>
          {tickets.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No tickets yet. Pick an event below.</p> : (
            <ul className="mt-3 divide-y">{tickets.map((t) => (
              <li key={t.ref} className="py-3 text-sm"><p className="font-semibold">{t.event}</p><p className="text-muted-foreground">{day(t.date)} · {t.type} · <span className="font-mono">{t.ref}</span></p></li>))}</ul>
          )}
        </section>
        <section aria-labelledby="ev" className="rounded-2xl border bg-background p-5">
          <h2 id="ev" className="flex items-center gap-2 font-bold"><CalendarDays className="size-5 text-primary" aria-hidden="true" /> Upcoming events</h2>
          <ul className="mt-3 divide-y">{EVENTS.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div><p className="font-semibold">{e.title}</p><p className="text-muted-foreground">{day(e.date)} · {e.venue}</p></div>
              <span className="shrink-0 font-semibold">{e.price === null ? "Free" : mwk(e.price)}</span>
            </li>))}</ul>
        </section>
        <section aria-labelledby="ann" className="rounded-2xl border bg-background p-5">
          <h2 id="ann" className="flex items-center gap-2 font-bold"><Megaphone className="size-5 text-primary" aria-hidden="true" /> Announcements</h2>
          <ul className="mt-3 divide-y">{ANNOUNCEMENTS.map((a) => (<li key={a.id} className="py-3 text-sm"><p className="font-semibold">{a.title}</p><p className="text-muted-foreground">{a.body}</p></li>))}</ul>
        </section>
      </div>
    </div>
  );
}
