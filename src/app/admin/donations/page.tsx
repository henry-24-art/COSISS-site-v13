import { Suspense } from "react";
import { Download, Search } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { donationTotals, filterDonations } from "../../../lib/data/donations";
import { activeProvider } from "../../../lib/payments/provider";
import { DONOR_TYPE_LABEL, formatPhone } from "../../../lib/donations/schema";
import { dayTime, mwk } from "../../../lib/format";
import type { DonationStatus } from "../../../lib/data/db";
import { DataTable, PageHeader, Pill, StatCard, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { PageSkeleton } from "../../../components/portal/skeleton";
import { cancelDonationAction, recordDonationAction } from "../actions";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const field = "h-11 rounded-md border bg-card px-3 text-sm";
const STATUS: Record<DonationStatus, [string, "green" | "amber" | "red" | "slate"]> = {
  paid: ["Paid", "green"], pending: ["Waiting for payment", "amber"], failed: ["Not completed", "red"], cancelled: ["Cancelled", "slate"],
};

export default function DonationsPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams} /></Suspense>;
}

/** Donations from the public Donate page. Online ones settle themselves through PayChangu; the Treasurer
 *  records the rest (cash or mobile money sent straight to them) and can cancel ones that never come. */
async function List({ searchParams }: { searchParams: SP }) {
  const user = await requireAdmin("/admin/donations", "finance.view");
  const canRecord = user.permissions.includes("payments.record");
  const sp = await searchParams;
  const f = { q: one(sp.q), status: one(sp.status), type: one(sp.type) };
  const rows = filterDonations(f);
  const all = donationTotals();
  const online = activeProvider() !== null;
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v))).toString();

  return (
    <div className="space-y-6">
      {sp.done === "recorded" && <Notice tone="success" title="Payment recorded. The donation is paid and shows in the Treasurer dashboard." />}
      {sp.done === "cancelled" && <Notice tone="info" title="Donation cancelled." />}
      <PageHeader title="Donations" description={online ? "Online donations are confirmed by PayChangu on their own. Record cash and direct mobile money here." : "Online payment isn't switched on yet, so donors are asked to pay you directly. Record each payment here when it arrives."}
        actions={<a href={`/admin/donations/export?${qs}`} data-nowave className={btn.outline}><Download className="size-4" aria-hidden="true" /> Export CSV</a>} />
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Received" value={mwk(all.received)} hint={`${all.paidCount} paid donation${all.paidCount === 1 ? "" : "s"}`} tone="green" />
        <StatCard label="Waiting for payment" value={all.pending} tone={all.pending ? "gold" : "default"} href="/admin/donations?status=pending" />
        <StatCard label="From students" value={all.students} hint="Paid donations" />
        <StatCard label="From others" value={all.paidCount - all.students} hint="Paid donations" />
      </div>
      <form method="get" className="flex flex-wrap gap-3" role="search">
        <label className="relative min-w-56 flex-1"><span className="sr-only">Search reference, name or phone</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input name="q" defaultValue={f.q} placeholder="Reference, name or phone" className={`${field} w-full pl-9`} /></label>
        <label><span className="sr-only">Status</span><select name="status" defaultValue={f.status} className={field}><option value="">All statuses</option>{Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label><span className="sr-only">Donor</span><select name="type" defaultValue={f.type} className={field}><option value="">Students and others</option><option value="student">Students</option><option value="non_student">Not students</option></select></label>
        <button className={btn.dark + " h-11"}>Apply</button>
      </form>
      <DataTable caption="Donations" head={["Reference", "Donor", "Student?", "Amount", "Started", "Status", ""]} minWidth={900}
        empty={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{f.q || f.status || f.type ? "No donations match." : "No donations yet. They appear here as soon as someone uses the Donate page."}</p> : undefined}>
        {rows.slice(0, 100).map((d) => (
          <tr key={d.ref} className="align-top hover:bg-surface/60">
            <td className="whitespace-nowrap p-3 text-xs font-semibold">{d.ref}<span className="block font-normal text-muted-foreground">{d.provider === "paychangu" ? "Online" : "Pay the Treasurer"}</span></td>
            <td className="p-3"><span className="font-semibold">{d.name}</span><a href={`tel:${d.phone}`} className="block whitespace-nowrap text-xs text-primary hover:underline">{formatPhone(d.phone)}</a></td>
            <td className="p-3">{DONOR_TYPE_LABEL[d.donorType]}{d.occupation && <span className="block text-xs text-muted-foreground">{d.occupation}</span>}</td>
            <td className="whitespace-nowrap p-3 font-semibold tabular-nums">{mwk(d.amount)}</td>
            <td className="whitespace-nowrap p-3">{dayTime(d.createdAt)}</td>
            <td className="p-3"><Pill tone={STATUS[d.status][1]}>{STATUS[d.status][0]}</Pill>
              {d.status === "paid" && <span className="block text-xs text-muted-foreground">{d.channel}, {d.paidAt && dayTime(d.paidAt)}</span>}
              {d.note && d.status !== "paid" && <span className="block max-w-[14rem] text-xs text-muted-foreground">{d.note}</span>}</td>
            <td className="p-3">
              {canRecord && d.status === "pending" && (
                <div className="flex flex-col items-end gap-2">
                  <form action={recordDonationAction.bind(null, d.ref)} className="flex flex-col items-end gap-2">
                    <label><span className="sr-only">How it was paid</span>
                      <select name="channel" defaultValue="Cash" className="h-9 rounded-md border bg-card px-2 text-sm">{["Cash", "Airtel Money", "TNM Mpamba", "Bank"].map((c) => <option key={c}>{c}</option>)}</select></label>
                    <button className={btn.gold + " h-9 whitespace-nowrap"}>Record payment</button>
                  </form>
                  <form action={cancelDonationAction.bind(null, d.ref)}><button className="text-sm font-semibold text-destructive hover:underline">Cancel</button></form>
                </div>
              )}
            </td>
          </tr>))}
      </DataTable>
      {rows.length > 100 && <p className="text-sm text-muted-foreground">Showing the first 100 of {rows.length}. Narrow the filters or export them all.</p>}
    </div>
  );
}
