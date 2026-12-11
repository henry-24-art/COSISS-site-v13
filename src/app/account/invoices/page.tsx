import { requireUser } from "../../../lib/auth/dal";
import { invoicesFor, paymentsFor, userById } from "../../../lib/data/db";
import { day, dayTime, mwk } from "../../../lib/format";
import { DataTable, EmptyState, PageHeader, Panel, PayStatus, Pill } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { HowToPay } from "../../../components/portal/how-to-pay";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const FEATURE: Record<string, string> = { benefits: "member benefits", events: "members-only events", innovations: "innovation submissions", mentorship: "mentorship", documents: "document downloads" };

/** My invoices (REN-07, BIL-02, PAY-05): outstanding first with how to pay, then paid with receipts, then cancelled.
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
    <div className="space-y-10">
      {unlock && outstanding[0] && (
        <Notice tone="lock" title="Pay your membership invoice to unlock this">
          {`You tried to open ${unlock}. It opens as soon as your invoice is paid.`}
        </Notice>
      )}
      {sp.done === "applied" && <Notice tone="success" title="Application received. Your invoice is ready.">Pay it below to activate your membership.</Notice>}

      <PageHeader title="Invoices and payments" description="What you owe, what you have paid, and every receipt." />

      <Panel title="Outstanding"
        action={outstanding.length > 0 && <span className="text-sm font-bold tabular-nums">{mwk(outstanding.reduce((s, i) => s + i.amount, 0))}</span>}>
        {outstanding.length === 0 ? <p className="text-sm text-muted-foreground">You don&apos;t owe anything. Thank you.</p> : (
          <ul className="divide-y">{outstanding.map((i) => (
            <li key={i.number} className="grid gap-4 py-4 md:grid-cols-[1fr_auto] md:items-start">
              <div>
                <p className="font-semibold">{i.description} {i.status === "overdue" && <Pill tone="red">Overdue</Pill>}</p>
                <p className="text-sm text-muted-foreground">Invoice {i.number}, issued {day(i.issuedOn)}, due {day(i.due)}</p>
                <div className="mt-3"><HowToPay invoice={i.number} amount={i.amount} /></div>
              </div>
              <span className="font-display text-2xl font-extrabold tabular-nums">{mwk(i.amount)}</span>
            </li>))}</ul>
        )}
      </Panel>

      <Panel title="Paid">
        {paid.length === 0 ? <EmptyState title="No paid invoices yet" /> : (
          <ul className="divide-y">{paid.map((i) => (
            <li key={i.number} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div><p className="font-semibold">{i.description}</p><p className="text-muted-foreground">Invoice {i.number}, paid {day(i.paidOn!)} by {i.channel}</p></div>
              <span className="font-semibold tabular-nums">{mwk(i.amount)}</span>
            </li>))}</ul>
        )}
      </Panel>

      {cancelled.length > 0 && (
        <Panel title="Cancelled">
          <ul className="divide-y">{cancelled.map((i) => (
            <li key={i.number} className="py-3 text-sm"><p className="font-semibold">{i.description} <Pill>Cancelled</Pill></p><p className="text-muted-foreground">Invoice {i.number}. {i.voidReason}</p></li>))}</ul>
        </Panel>
      )}

      <Panel title="Payment history">
        <DataTable caption="Payment history" head={["Date", "What for", "Channel", "Reference", "Amount", "Status"]} minWidth={640}
          empty={payments.length === 0 ? <p className="py-5 text-sm text-muted-foreground">No payments yet.</p> : undefined}>
          {payments.map((p) => (
            <tr key={p.ref}><td className="whitespace-nowrap p-3">{dayTime(p.at)}</td><td className="p-3">{p.source}</td><td className="p-3">{p.channel}</td><td className="p-3 text-xs">{p.ref}</td><td className="p-3 font-semibold tabular-nums">{mwk(p.amount)}</td><td className="p-3"><PayStatus s={p.status} /></td></tr>
          ))}
        </DataTable>
      </Panel>
    </div>
  );
}
