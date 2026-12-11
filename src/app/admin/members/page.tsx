import Link from "next/link";
import { Suspense } from "react";
import { Download, Search } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { REGISTER, type MembershipState } from "../../../lib/auth/sample-data";
import { StatusBadge } from "../../../components/portal/status-badge";
import { Skeleton } from "../../../components/portal/skeleton";

const STATES: MembershipState[] = ["active", "renewal_due", "grace", "lapsed", "pending", "alumni"];
const STATE_LABEL: Record<string, string> = { active: "Active", renewal_due: "Renewal due", grace: "Grace period", lapsed: "Lapsed", pending: "Pending", alumni: "Alumni" };
const PER = 10;
type Params = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// searchParams is runtime data, so it is read inside a Suspense boundary (cacheComponents is on).
export default function MembersPage({ searchParams }: { searchParams: Params }) {
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-12 w-72" /><Skeleton className="h-96" /></div>}>
      <Register searchParams={searchParams} />
    </Suspense>
  );
}

async function Register({ searchParams }: { searchParams: Params }) {
  await requireAdmin("/admin/members", "members.view");
  const sp = await searchParams;
  const q = one(sp.q).trim().toLowerCase();
  const status = one(sp.status);
  const page = Math.max(1, parseInt(one(sp.page), 10) || 1);

  const rows = REGISTER.filter((r) => (!status || r.state === status) && (!q || r.name.toLowerCase().includes(q) || r.regNo.toLowerCase().includes(q)));
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const cur = Math.min(page, pages);
  const slice = rows.slice((cur - 1) * PER, cur * PER);
  const href = (p: number) => `/admin/members?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(p) })}`;
  const exportHref = `/admin/members/export?${new URLSearchParams({ ...(q && { q }), ...(status && { status }) })}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="label text-primary">People</p><h1 className="display mt-2 text-4xl sm:text-5xl">Members</h1>
          <p className="mt-2 text-muted-foreground">{rows.length} {rows.length === 1 ? "person" : "people"} match.</p></div>
        <a href={exportHref} className="inline-flex h-11 items-center gap-2 rounded-md border bg-background px-4 text-sm font-bold hover:bg-surface"><Download className="size-4" aria-hidden="true" /> Export CSV</a>
      </div>

      <form method="get" className="flex flex-wrap gap-3" role="search">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search by name or registration number</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input name="q" defaultValue={one(sp.q)} placeholder="Search name or reg. number" className="h-11 w-full rounded-md border bg-background pl-9 pr-3 text-sm" />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select name="status" defaultValue={status} className="h-11 rounded-md border bg-background px-3 text-sm">
            <option value="">All statuses</option>
            {STATES.map((s) => <option key={s} value={s}>{STATE_LABEL[s]}</option>)}
          </select>
        </label>
        <button className="h-11 rounded-md bg-foreground px-5 text-sm font-bold text-background">Apply</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border bg-background">
        <table className="w-full min-w-[680px] text-left text-sm">
          <caption className="sr-only">Member register</caption>
          <thead className="border-b bg-surface text-xs uppercase tracking-wider text-muted-foreground"><tr>
            <th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Reg. number</th><th scope="col" className="p-3">Programme</th><th scope="col" className="p-3">Year</th><th scope="col" className="p-3">Status</th><th scope="col" className="p-3">Joined</th></tr></thead>
          <tbody className="divide-y">
            {slice.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No members match. Try clearing the filters.</td></tr>}
            {slice.map((r) => (
              <tr key={r.id}><td className="p-3 font-semibold">{r.name}</td><td className="p-3 font-mono text-xs">{r.regNo}</td><td className="p-3">{r.programme}</td><td className="p-3">{r.yearOfStudy}</td><td className="p-3"><StatusBadge state={r.state} /></td><td className="p-3">{r.yearJoined}</td></tr>))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Pages" className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Page {cur} of {pages}</span>
        <div className="flex gap-2">
          {cur > 1 ? <Link href={href(cur - 1)} className="rounded-md border px-4 py-2 font-semibold hover:bg-surface">Previous</Link> : <span className="rounded-md border px-4 py-2 opacity-40">Previous</span>}
          {cur < pages ? <Link href={href(cur + 1)} className="rounded-md border px-4 py-2 font-semibold hover:bg-surface">Next</Link> : <span className="rounded-md border px-4 py-2 opacity-40">Next</span>}
        </div>
      </nav>
    </div>
  );
}
