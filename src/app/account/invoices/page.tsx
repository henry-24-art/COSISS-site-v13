import { CreditCard, Download, Receipt } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { invoicesFor, paymentsFor, userById } from "../../../lib/demo/db";
import { day, dayTime, mwk } from "../../../lib/format";
import { DataTable, EmptyState, PageHeader, Panel, PayStatus, Pill, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { payInvoice } from "../actions";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const FEATURE: Record<string, string> = { benefits: "member benefits", events: "members-only events", innovations: "innovation submissions", mentorship: "mentorship", documents: "document downloads" };

/** My invoices (REN-07, BIL-02, PAY-05): outstanding first with a Pay button, then paid with receipts, then cancelled.
 *  Also the landing page for the access guard (REN-05): ?unlock=<feature> shows the "pay to unlock" banner. */
export default async function InvoicesPage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account/invoices");
  const sp = await searchParams;
  const u = userById(me.id)!;
  const all = invoicesFor(u.id);
  const outstanding = all.filter((i) => i.status === "issued" || i.status === "overdue").sort((a, b) => a.due.localeCompare(b.due));
  const paid = all.filter((i) => i.status === "paid").sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? ""));
  const cancelled = all.filter((i) => i.status === "void");
  const payments = paymentsFor(u.id);
  const unlock = typeof sp.unlock === "string" ? FEATURE[sp.unlock] ?? "this" : null;

  return (
    <div className="space-y-6">
      {unlock && outstanding[0] && (
        <Notice tone="lock" title="Pay your membership invoice to unlock this" action={<PayButton number={outstanding[0].number} amount={outstanding[0].amount} />}>
          {`You tried to open ${unlock}. It opens as soon as your invoice is paid, without signing out.`}
        </Notice>
      )}
      {sp.done === "paid" && <Notice tone="success" title="Payment received. Your membership is active.">Your receipt is below. Member-only features are open now.</Notice>}
      {sp.done === "applied" && <Notice tone="success" title="Application received. Your invoice is ready.">Pay it below to activate your membership.</Notice>}
      {sp.error === "verify-email" && <Notice tone="warning" title="Verify your email before paying">Open the link we emailed you, or use the button on your dashboard.</Notice>}

      <PageHeader eyebrow="Membership" title="Invoices and payments" description="What you owe, what you have paid, and every receipt." />

      <Panel title={`Outstanding (${outstanding.length})`} icon={<CreditCard className="size-5 text-primary" aria-hidden="true" />}
        action={outstanding.length > 0 && <span className="text-sm font-bold tabular-nums">{mwk(outstanding.reduce((s, i) => s + i.amount, 0))}</span>}>
        {outstanding.length === 0 ? <p className="text-sm text-muted-foreground">You don&apos;t owe anything. Thank you.</p> : (
          <ul className="space-y-3">{outstanding.map((i) => (
            <li key={i.number} className="flex flex-col gap-3 rounded-xl border-2 border-[#ecd48a] bg-[#fffaf0] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{i.description} {i.status === "overdue" && <Pill tone="red">Overdue</Pill>}</p>
                <p className="text-sm text-muted-foreground"><span className="font-mono">{i.number}</span> · issued {day(i.issuedOn)} · due {day(i.due)}</p>
              </div>
              <div className="flex items-center gap-3"><span className="font-display text-xl font-extrabold">{mwk(i.amount)}</span><PayButton number={i.number} amount={i.amount} /></div>
            </li>))}</ul>
        )}
      </Panel>

      <Panel title={`Paid (${paid.length})`} icon={<Receipt className="size-5 text-primary" aria-hidden="true" />}>
        {paid.length === 0 ? <EmptyState title="No paid invoices yet" /> : (
          <ul className="divide-y">{paid.map((i) => (
            <li key={i.number} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div><p className="font-semibold">{i.description}</p><p className="text-muted-foreground"><span className="font-mono">{i.number}</span> · paid {day(i.paidOn!)} via {i.channel}</p></div>
              <div className="flex items-center gap-3"><span className="font-semibold tabular-nums">{mwk(i.amount)}</span>
                <button type="button" disabled title="PDF receipts arrive with the API (BIL-03)" className={`${btn.outline} h-9`}><Download className="size-4" aria-hidden="true" /> Receipt PDF</button></div>
            </li>))}</ul>
        )}
      </Panel>

      {cancelled.length > 0 && (
        <Panel title={`Cancelled (${cancelled.length})`}>
          <ul className="divide-y">{cancelled.map((i) => (
            <li key={i.number} className="py-3 text-sm"><p className="font-semibold">{i.description} <Pill>Cancelled</Pill></p><p className="text-muted-foreground"><span className="font-mono">{i.number}</span> · {i.voidReason}</p></li>))}</ul>
        </Panel>
      )}

      <section aria-labelledby="hist" className="space-y-3">
        <h2 id="hist" className="font-bold">Payment history</h2>
        <DataTable caption="Payment history" head={["Date", "What for", "Channel", "Reference", "Amount", "Status"]} minWidth={640}
          empty={payments.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No payments yet.</p> : undefined}>
          {payments.map((p) => (
            <tr key={p.ref}><td className="whitespace-nowrap p-3">{dayTime(p.at)}</td><td className="p-3">{p.source}</td><td className="p-3">{p.channel}</td><td className="p-3 font-mono text-xs">{p.ref}</td><td className="p-3 font-semibold tabular-nums">{mwk(p.amount)}</td><td className="p-3"><PayStatus s={p.status} /></td></tr>
          ))}
        </DataTable>
      </section>
    </div>
  );
}

function PayButton({ number, amount }: { number: string; amount: number }) {
  return (
    <form action={payInvoice.bind(null, number)} className="flex items-center gap-2">
      <label className="sr-only" htmlFor={`ch-${number}`}>Pay with</label>
      <select id={`ch-${number}`} name="channel" className="h-10 rounded-md border bg-card px-2 text-sm">
        <option>Airtel Money</option><option>TNM Mpamba</option><option>Card</option>
      </select>
      <button className={btn.gold}><CreditCard className="size-4" aria-hidden="true" /> Pay {mwk(amount)}</button>
    </form>
  );
}
