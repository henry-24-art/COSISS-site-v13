import Link from "next/link";
import { Suspense } from "react";
import { Download, Search } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { PROGRAMMES } from "../../../lib/auth/sample-data";
import { STATE_LABEL, filterRegister } from "../../../lib/demo/reports";
import { DataTable, PageHeader, btn } from "../../../components/dash/ui";
import { StatusBadge } from "../../../components/portal/status-badge";
import { Skeleton } from "../../../components/portal/skeleton";

const STATES = ["active", "renewal_due", "grace", "lapsed", "pending", "alumni", "none"] as const;
const PER = 15;
type Params = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const field = "h-11 rounded-md border bg-card px-3 text-sm";

// searchParams is runtime data, so it is read inside a Suspense boundary (cacheComponents is on).
export default function MembersPage({ searchParams }: { searchParams: Params }) {
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-12 w-72" /><Skeleton className="h-11" />{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>}>
      <Register searchParams={searchParams} />
    </Suspense>
  );
}

async function Register({ searchParams }: { searchParams: Params }) {
  const user = await requireAdmin("/admin/members", "members.view");
  const sp = await searchParams;
  const f = { q: one(sp.q), status: one(sp.status), programme: one(sp.programme), joined: one(sp.joined) };
  const page = Math.max(1, parseInt(one(sp.page), 10) || 1);
  const rows = filterRegister(f);
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const cur = Math.min(page, pages);
  const slice = rows.slice((cur - 1) * PER, cur * PER);
  const qs = (extra: Record<string, string>) => new URLSearchParams(Object.fromEntries(Object.entries({ ...f, ...extra }).filter(([, v]) => v))).toString();
  const canExport = user.permissions.includes("members.export");

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Members" title="Member register" description={`${rows.length} ${rows.length === 1 ? "person matches" : "people match"} these filters.`}
        actions={canExport && <a href={`/admin/members/export?${qs({})}`} data-nowave className={btn.outline}><Download className="size-4" aria-hidden="true" /> Export CSV</a>} />

      <form method="get" className="flex flex-wrap gap-3" role="search">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search by name, registration number, email or member number</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input name="q" defaultValue={f.q} placeholder="Search name, reg. number, email" className={`${field} w-full pl-9`} />
        </label>
        <label><span className="sr-only">Status</span>
          <select name="status" defaultValue={f.status} className={field}><option value="">All statuses</option>{STATES.map((s) => <option key={s} value={s}>{STATE_LABEL[s]}</option>)}</select></label>
        <label><span className="sr-only">Programme</span>
          <select name="programme" defaultValue={f.programme} className={field}><option value="">All programmes</option>{Object.values(PROGRAMMES).map((p) => <option key={p} value={p}>{p.replace("BSc ", "")}</option>)}</select></label>
        <label><span className="sr-only">Year joined</span>
          <select name="joined" defaultValue={f.joined} className={field}><option value="">Any year joined</option>{[2022, 2023, 2024, 2025, 2026].map((y) => <option key={y}>{y}</option>)}</select></label>
        <button className={btn.dark + " h-11"}>Apply</button>
        {(f.q || f.status || f.programme || f.joined) && <Link href="/admin/members" className={btn.outline + " h-11"}>Clear</Link>}
      </form>

      <DataTable caption="Member register" head={["Name", "Reg. number", "Programme", "Year", "Status", "Member no.", "Joined"]} minWidth={820}
        empty={slice.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No members match. Try clearing the filters.</p> : undefined}>
        {slice.map((r) => (
          <tr key={r.id} className="hover:bg-surface/60">
            <td className="p-3"><Link href={`/admin/members/${r.id}`} className="font-semibold text-primary hover:underline">{r.name}</Link><span className="block text-xs text-muted-foreground">{r.email}</span></td>
            <td className="p-3 font-mono text-xs">{r.regNo ?? "None"}</td><td className="p-3">{r.programme.replace("BSc ", "")}</td><td className="p-3">{r.yearOfStudy ?? "Graduated"}</td>
            <td className="p-3"><StatusBadge state={r.membership.state} /></td><td className="p-3 font-mono text-xs">{r.membership.number ?? "None"}</td><td className="p-3">{r.membership.since ?? "Not yet"}</td>
          </tr>))}
      </DataTable>

      <nav aria-label="Pages" className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Page {cur} of {pages}</span>
        <div className="flex gap-2">
          {cur > 1 ? <Link href={`/admin/members?${qs({ page: String(cur - 1) })}`} className={btn.outline}>Previous</Link> : <span className={`${btn.outline} opacity-40`}>Previous</span>}
          {cur < pages ? <Link href={`/admin/members?${qs({ page: String(cur + 1) })}`} className={btn.outline}>Next</Link> : <span className={`${btn.outline} opacity-40`}>Next</span>}
        </div>
      </nav>
    </div>
  );
}
