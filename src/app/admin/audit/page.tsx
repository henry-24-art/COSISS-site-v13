import { Suspense } from "react";
import { requireAdmin } from "../../../lib/auth/dal";
import { ACTION_LABEL, store, type AuditAction } from "../../../lib/auth/store";
import { dayTime } from "../../../lib/format";
import { DataTable, PageHeader, Pill, btn } from "../../../components/dash/ui";
import { PageSkeleton } from "../../../components/portal/skeleton";
import Link from "next/link";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function AuditPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<PageSkeleton />}><Audit searchParams={searchParams} /></Suspense>;
}

/** Audit log (ADM-04, AUD-01, AUD-07): who did what, from where. Filter by person, action and IP. Nobody can edit it. */
async function Audit({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/audit", "audit.view");
  const sp = await searchParams;
  const q = one(sp.q).toLowerCase(), action = one(sp.action), ip = one(sp.ip);
  const rows = store.audit.filter((a) => (!q || a.who.toLowerCase().includes(q)) && (!action || a.action === action) && (!ip || a.ip.includes(ip)));
  const field = "h-11 rounded-md border bg-card px-3 text-sm";
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Audit log" description="Who did what, from where. Newest first. Entries can't be edited." />
      <form method="get" className="flex flex-wrap gap-3" role="search">
        <label className="min-w-48 flex-1"><span className="sr-only">Person</span><input name="q" defaultValue={one(sp.q)} placeholder="Person" className={`${field} w-full`} /></label>
        <label><span className="sr-only">Action</span><select name="action" defaultValue={action} className={field}><option value="">All actions</option>{(Object.keys(ACTION_LABEL) as AuditAction[]).map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}</option>)}</select></label>
        <label><span className="sr-only">IP address</span><input name="ip" defaultValue={ip} placeholder="IP address" className={`${field} w-40 font-mono`} /></label>
        <button className={btn.dark + " h-11"}>Apply</button>
        {(q || action || ip) && <Link href="/admin/audit" className={btn.outline + " h-11"}>Clear</Link>}
      </form>
      <DataTable caption="Audit log" head={["When", "Who", "Action", "Device", "IP", "Location"]} minWidth={860}
        empty={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">Nothing matches.</p> : undefined}>
        {rows.slice(0, 150).map((a) => (
          <tr key={a.id}>
            <td className="whitespace-nowrap p-3">{dayTime(a.at)}</td><td className="p-3 font-semibold">{a.who}</td>
            <td className="p-3">{ACTION_LABEL[a.action]} {a.action.includes("failed") || a.action.includes("blocked") || a.action.includes("banned") ? <Pill tone="red">Security</Pill> : null}{a.detail && <span className="block text-xs text-muted-foreground">{a.detail}</span>}</td>
            <td className="p-3">{a.device}</td><td className="p-3 font-mono text-xs">{a.ip}</td><td className="p-3">{a.location}</td>
          </tr>))}
      </DataTable>
    </div>
  );
}
