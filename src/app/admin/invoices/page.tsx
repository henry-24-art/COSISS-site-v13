import Link from "next/link";
import { Suspense } from "react";
import { Download, Search } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { PROGRAMMES } from "../../../lib/auth/sample-data";
import { userById } from "../../../lib/demo/db";
import { filterInvoices } from "../../../lib/demo/reports";
import { day, mwk } from "../../../lib/format";
import { DataTable, PageHeader, StatCard, btn } from "../../../components/dash/ui";
import { InvoiceStatus } from "../../../components/dash/invoice-status";
import { PageSkeleton } from "../../../components/portal/skeleton";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const field = "h-11 rounded-md border bg-card px-3 text-sm";

export default function InvoicesPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams} /></Suspense>;
}

/** BIL-06: list, filter (status, year, programme) and export invoices. */
async function List({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/invoices", "finance.view");
  const sp = await searchParams;
  const f = { q: one(sp.q), status: one(sp.status), year: one(sp.year), programme: one(sp.programme) };
  const rows = filterInvoices(f);
  const sum = (s: string[]) => rows.filter((i) => s.includes(i.status)).reduce((t, i) => t + i.amount, 0);
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v))).toString();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Finance" title="Invoices" description="Every membership invoice, with its pay link. Open one to void it or record cash." actions={<a href={`/admin/invoices/export?${qs}`} data-nowave className={btn.outline}><Download className="size-4" aria-hidden="true" /> Export CSV</a>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Paid" value={mwk(sum(["paid"]))} tone="green" />
        <StatCard label="Outstanding" value={mwk(sum(["issued", "overdue"]))} tone="gold" />
        <StatCard label="Of which overdue" value={mwk(sum(["overdue"]))} tone="red" />
      </div>
      <form method="get" className="flex flex-wrap gap-3" role="search">
        <label className="relative min-w-56 flex-1"><span className="sr-only">Search invoice number or name</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input name="q" defaultValue={f.q} placeholder="Invoice number or name" className={`${field} w-full pl-9`} /></label>
        <label><span className="sr-only">Status</span><select name="status" defaultValue={f.status} className={field}><option value="">All statuses</option><option value="open">Outstanding (issued or overdue)</option><option value="issued">Issued</option><option value="overdue">Overdue</option><option value="paid">Paid</option><option value="void">Void</option></select></label>
        <label><span className="sr-only">Membership year</span><select name="year" defaultValue={f.year} className={field}><option value="">All years</option>{["2027/28", "2026/27", "2025/26", "2024/25", "2023/24", "2022/23"].map((y) => <option key={y}>{y}</option>)}</select></label>
        <label><span className="sr-only">Programme</span><select name="programme" defaultValue={f.programme} className={field}><option value="">All programmes</option>{Object.values(PROGRAMMES).map((p) => <option key={p} value={p}>{p.replace("BSc ", "")}</option>)}</select></label>
        <button className={btn.dark + " h-11"}>Apply</button>
      </form>
      <DataTable caption="Invoices" head={["Invoice", "Member", "For", "Issued", "Due", "Amount", "Status"]} minWidth={860}
        empty={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No invoices match.</p> : undefined}>
        {rows.slice(0, 60).map((i) => (
          <tr key={i.number} className="hover:bg-surface/60">
            <td className="p-3"><Link href={`/admin/invoices/${i.number}`} className="font-mono text-xs font-semibold text-primary hover:underline">{i.number}</Link></td>
            <td className="p-3">{userById(i.userId)?.name}</td><td className="p-3">{i.description}</td><td className="p-3">{day(i.issuedOn)}</td><td className="p-3">{day(i.due)}</td>
            <td className="p-3 font-semibold tabular-nums">{mwk(i.amount)}</td><td className="p-3"><InvoiceStatus s={i.status} /></td>
          </tr>))}
      </DataTable>
      {rows.length > 60 && <p className="text-sm text-muted-foreground">Showing the first 60 of {rows.length}. Narrow the filters or export them all.</p>}
    </div>
  );
}
