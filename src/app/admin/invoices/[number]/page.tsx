import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Ban, Banknote, ExternalLink } from "lucide-react";
import { requireAdmin } from "../../../../lib/auth/dal";
import { db, userById } from "../../../../lib/demo/db";
import { day, dayTime, mwk } from "../../../../lib/format";
import { PageHeader, Panel, PayStatus, btn } from "../../../../components/dash/ui";
import { InvoiceStatus } from "../../../../components/dash/invoice-status";
import { Notice } from "../../../../components/portal/notice";
import { PageSkeleton } from "../../../../components/portal/skeleton";
import { PseudoQr } from "../../../../components/portal/pseudo-qr";
import { recordPaymentAction, voidInvoiceAction } from "../../actions";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ done?: string; error?: string }> };
export default function InvoiceDetail(props: Props) {
  return <Suspense fallback={<PageSkeleton />}><Detail {...props} /></Suspense>;
}

/** One invoice (BIL-01 to BIL-06): details, its payments, and the Treasurer's two actions: record cash, or void with a reason. */
async function Detail({ params, searchParams }: Props) {
  const admin = await requireAdmin("/admin/invoices", "finance.view");
  const { number } = await params;
  const sp = await searchParams;
  const inv = db.invoices.find((i) => i.number === decodeURIComponent(number));
  if (!inv) notFound();
  const u = userById(inv.userId)!;
  const pays = db.payments.filter((p) => p.invoice === inv.number);
  const open = inv.status === "issued" || inv.status === "overdue";
  const can = (p: string) => admin.permissions.includes(p as never);
  return (
    <div className="space-y-6">
      {sp.done === "voided" && <Notice tone="success" title="Invoice voided. The application is cancelled." />}
      {sp.done === "recorded" && <Notice tone="success" title="Payment recorded. The membership is active and a receipt was issued." />}
      {sp.error === "reason" && <Notice tone="warning" title="Give a reason of at least 5 characters to void an invoice." />}
      <PageHeader crumbs={[{ href: "/admin/invoices", label: "Invoices" }]} title={inv.number} description={`${inv.description} for ${u.name}.`} actions={<InvoiceStatus s={inv.status} />} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel title="Invoice">
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            {[["Member", u.name], ["Registration number", u.regNo ?? "None"], ["Email", u.email], ["Issued", day(inv.issuedOn)], ["Due", day(inv.due)], ["Amount", mwk(inv.amount)],
              ["Paid on", inv.paidOn ? day(inv.paidOn) : "Not paid"], ["Channel", inv.channel ?? "None"], ["Void reason", inv.voidReason ?? "None"]].map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
          <h3 className="mt-6 text-sm font-bold">Payments against this invoice</h3>
          {pays.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">None yet.</p> : (
            <ul className="mt-2 divide-y text-sm">{pays.map((p) => <li key={p.ref} className="flex items-center justify-between py-2"><span>{dayTime(p.at)} · {p.channel} · <span className="font-mono text-xs">{p.ref}</span></span><PayStatus s={p.status} /></li>)}</ul>
          )}
          <p className="mt-4"><Link href={`/admin/members/${u.id}?tab=invoices`} className="text-sm font-semibold text-primary hover:underline">Open {u.name.split(" ")[0]}&apos;s record</Link></p>
        </Panel>
        <div className="space-y-5">
          <Panel title="Pay link">
            <div className="flex items-center gap-4"><PseudoQr value={`pay:${inv.number}`} size={96} /><p className="text-sm text-muted-foreground">Members pay from their portal or this link. Each click starts a fresh PayChangu checkout for the amount still owed.</p></div>
            <p className="mt-3 flex items-center gap-1 break-all font-mono text-xs text-muted-foreground"><ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /> cosiss.mw/pay/{inv.number}</p>
          </Panel>
          {open && can("payments.record") && (
            <Panel title="Record cash or bank payment">
              <form action={recordPaymentAction.bind(null, inv.number)} className="space-y-3">
                <label className="block text-sm"><span className="font-semibold">Received as</span>
                  <select name="channel" className="mt-1 h-11 w-full rounded-md border bg-card px-3"><option>Cash</option><option>Bank</option></select></label>
                <button className={`${btn.gold} w-full`}><Banknote className="size-4" aria-hidden="true" /> Record {mwk(inv.amount)} received</button>
                <p className="text-xs text-muted-foreground">Invoices are paid in full only. This issues a receipt and activates the membership.</p>
              </form>
            </Panel>
          )}
          {open && can("invoices.void") && (
            <Panel title="Void this invoice">
              <form action={voidInvoiceAction.bind(null, inv.number)} className="space-y-3">
                <label className="block text-sm"><span className="font-semibold">Reason (the member sees this)</span>
                  <textarea name="reason" required minLength={5} rows={3} className="mt-1 w-full rounded-md border bg-card p-3" /></label>
                <button className={`${btn.danger} w-full`}><Ban className="size-4" aria-hidden="true" /> Void invoice and cancel the application</button>
                <p className="text-xs text-muted-foreground">This can&apos;t be undone. A voided invoice can&apos;t be paid; a new one can be issued.</p>
              </form>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
