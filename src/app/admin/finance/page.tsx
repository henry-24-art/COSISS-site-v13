import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, Banknote, Download, HandCoins, Hourglass, Undo2 } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { PERIOD_LABEL, filterPayments, financeSummary, incomeByMonth, type Period } from "../../../lib/data/reports";
import { dayTime, mwk, pct } from "../../../lib/format";
import { BarList, ColumnChart, DataTable, PageHeader, Panel, PayStatus, StatCard, btn } from "../../../components/dash/ui";
import { PageSkeleton } from "../../../components/portal/skeleton";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const PERIODS = Object.keys(PERIOD_LABEL) as Period[];
const field = "h-11 rounded-md border bg-card px-3 text-sm";

export default function FinancePage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<PageSkeleton />}><Finance searchParams={searchParams} /></Suspense>;
}

/** Treasurer dashboard (FIN-01, FIN-02, FIN-10, FIN-12): money received for a chosen period, by source and by channel,
 *  what is still owed, and the payment list with filters and export. Plain words, no debits and credits. */
async function Finance({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/finance", "finance.view");
  const sp = await searchParams;
  const period = (PERIODS.includes(one(sp.period) as Period) ? one(sp.period) : "year") as Period;
  const f = { status: one(sp.status), source: one(sp.source), channel: one(sp.channel), period };
  const s = financeSummary(period);
  const rows = filterPayments(f);
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v))).toString();

  return (
    <div className="space-y-6">
      <PageHeader title="Treasurer dashboard" description="Where the money came from, how it was paid, and what members still owe." actions={
        <nav aria-label="Period" className="flex flex-wrap gap-1 rounded-lg border bg-card p-1">
          {PERIODS.map((p) => <Link key={p} href={`/admin/finance?period=${p}`} aria-current={p === period ? "page" : undefined} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${p === period ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{PERIOD_LABEL[p].replace("Membership year ", "")}</Link>)}
        </nav>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Money received" value={mwk(s.received)} hint={`${s.count} payments, ${PERIOD_LABEL[period]}`} icon={<Banknote className="size-4" aria-hidden="true" />} tone="green" />
        <StatCard label="Invoiced" value={mwk(s.invoiced)} hint="Membership invoices issued in the period" icon={<HandCoins className="size-4" aria-hidden="true" />} tone="blue" />
        <StatCard label="Still owed by members" value={mwk(s.outstandingTotal)} hint={`${s.outstandingCount} invoices, ${pct(Math.round(s.collectionRate * 100), 100)} of this year collected`} icon={<Hourglass className="size-4" aria-hidden="true" />} tone="gold" href="/admin/invoices?status=open" />
        <StatCard label="Refunded" value={mwk(s.refunded)} hint={`PayChangu fees ${mwk(s.fees)}`} icon={<Undo2 className="size-4" aria-hidden="true" />} />
      </div>

      {(s.review.length > 0 || s.pending.length > 0 || s.failed.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {s.review.length > 0 && <Link href={`/admin/finance?period=${period}&status=needs_review`} className="inline-flex items-center gap-2 rounded-full border border-[#ecd48a] bg-[#fff8e1] px-3 py-1.5 text-sm font-semibold"><AlertTriangle className="size-4 text-amber-700" aria-hidden="true" /> {s.review.length} needs review</Link>}
          {s.pending.length > 0 && <Link href={`/admin/finance?period=${period}&status=pending`} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold">{s.pending.length} pending</Link>}
          {s.failed.length > 0 && <Link href={`/admin/finance?period=${period}&status=failed`} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold">{s.failed.length} failed</Link>}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="Income by source"><BarList label="Income by source" items={s.bySource} format={mwk} /></Panel>
        <Panel title="Income by channel"><BarList label="Income by payment channel" items={s.byChannel.map((c) => ({ ...c, color: c.label === "Airtel Money" ? "#d1283a" : c.label === "TNM Mpamba" ? "#1f8a5b" : c.label === "Card" ? "#315caa" : "#8a6d1e" }))} format={mwk} /></Panel>
        <Panel title="Last 6 months"><ColumnChart caption="Money received per month" data={incomeByMonth()} format={mwk} height={150} /></Panel>
      </div>

      <section aria-labelledby="pays" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="pays" className="font-bold">Payments <span className="font-normal text-muted-foreground">({rows.length})</span></h2>
          <a href={`/admin/finance/export?${qs}`} data-nowave className={btn.outline}><Download className="size-4" aria-hidden="true" /> Export CSV</a>
        </div>
        <form method="get" className="flex flex-wrap gap-3">
          <input type="hidden" name="period" value={period} />
          <label><span className="sr-only">Status</span><select name="status" defaultValue={f.status} className={field}><option value="">All statuses</option><option value="successful">Successful</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="needs_review">Needs review</option><option value="refunded">Refunded</option></select></label>
          <label><span className="sr-only">Source</span><select name="source" defaultValue={f.source} className={field}><option value="">All sources</option><option value="membership">Membership</option><option value="event">Events</option><option value="donation">Donations</option><option value="other">Other income</option></select></label>
          <label><span className="sr-only">Channel</span><select name="channel" defaultValue={f.channel} className={field}><option value="">All channels</option>{["Airtel Money", "TNM Mpamba", "Card", "Online", "Cash", "Bank"].map((c) => <option key={c}>{c}</option>)}</select></label>
          <button className={btn.dark + " h-11"}>Apply</button>
        </form>
        <DataTable caption="Payments" head={["When", "What happened", "Channel", "Reference", "Amount", "Status"]} minWidth={860}
          empty={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No payments match.</p> : undefined}>
          {rows.slice(0, 30).map((p) => (
            <tr key={p.ref}>
              <td className="whitespace-nowrap p-3">{dayTime(p.at)}</td>
              <td className="p-3">{p.status === "refunded" ? "Money out" : "Money in"}: <b>{p.payer}</b> {p.status === "refunded" ? "was refunded for" : "paid"} {p.source}{p.note && <span className="block text-xs text-muted-foreground">{p.note}</span>}</td>
              <td className="p-3">{p.channel}</td><td className="p-3 text-xs">{p.ref}</td><td className="p-3 font-semibold tabular-nums">{mwk(p.amount)}</td><td className="p-3"><PayStatus s={p.status} /></td>
            </tr>))}
        </DataTable>
        {rows.length > 30 && <p className="text-sm text-muted-foreground">Showing the latest 30 of {rows.length}. The export has them all.</p>}
      </section>
    </div>
  );
}
