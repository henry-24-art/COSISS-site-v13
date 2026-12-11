import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "../../../lib/auth/dal";
import { db, userById } from "../../../lib/demo/db";
import { day, mwk } from "../../../lib/format";
import { DataTable, PageHeader, Pill, StatCard, Tabs } from "../../../components/dash/ui";
import { PageSkeleton } from "../../../components/portal/skeleton";

type SP = Promise<{ tab?: string }>;
export default function ApplicationsPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams} /></Suspense>;
}

/** MEM-11: membership applications. No manual approval step: paying activates; Admins cancel unsuitable ones (voids the invoice). */
async function List({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/applications", "members.view");
  const { tab = "waiting" } = await searchParams;
  const apps = db.applications;
  const groups = { waiting: apps.filter((a) => a.status === "invoice_issued"), active: apps.filter((a) => a.status === "active"), cancelled: apps.filter((a) => a.status === "cancelled") };
  const rows = (groups[tab as keyof typeof groups] ?? groups.waiting).slice().sort((a, b) => b.appliedOn.localeCompare(a.appliedOn));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Members" title="Applications" description="Paying the invoice activates a membership automatically. Cancel an unsuitable application from its invoice." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Waiting for payment" value={groups.waiting.length} tone="gold" />
        <StatCard label="Paid and active" value={groups.active.length} tone="green" />
        <StatCard label="Cancelled" value={groups.cancelled.length} />
      </div>
      <Tabs base="/admin/applications" current={tab} tabs={[{ id: "waiting", label: "Invoice issued", count: groups.waiting.length }, { id: "active", label: "Paid (active)", count: groups.active.length }, { id: "cancelled", label: "Cancelled", count: groups.cancelled.length }]} />
      <DataTable caption="Membership applications" head={["Applicant", "Reg. number", "Programme", "Applied", "Invoice", "Status"]} minWidth={760}
        empty={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">Nothing here.</p> : undefined}>
        {rows.map((a) => {
          const u = userById(a.userId)!;
          return (
            <tr key={a.id}>
              <td className="p-3"><Link href={`/admin/members/${u.id}`} className="font-semibold text-primary hover:underline">{u.name}</Link><span className="block text-xs text-muted-foreground">{u.email}</span></td>
              <td className="p-3 font-mono text-xs">{u.regNo ?? "None"}</td><td className="p-3">{u.programme.replace("BSc ", "") || "Not given"}</td><td className="p-3">{day(a.appliedOn)}</td>
              <td className="p-3"><Link href={`/admin/invoices/${a.invoice}`} className="font-mono text-xs text-primary hover:underline">{a.invoice}</Link><span className="block text-xs text-muted-foreground">{mwk(5000)}</span></td>
              <td className="p-3">{a.status === "active" ? <Pill tone="green">Paid (active)</Pill> : a.status === "cancelled" ? <><Pill>Cancelled</Pill><span className="mt-1 block text-xs text-muted-foreground">{a.reason}</span></> : <Pill tone="amber">Invoice issued</Pill>}</td>
            </tr>
          );
        })}
      </DataTable>
    </div>
  );
}
