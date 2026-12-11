import { requireAdmin } from "../../../lib/auth/dal";
import { store } from "../../../lib/auth/store";

const LABEL = { sign_in: "Signed in", sign_in_failed: "Failed sign-in", sign_in_blocked: "Blocked (rate limit)", sign_in_banned: "Refused (suspended)", sign_out: "Signed out", sign_out_all: "Signed out everywhere", export_members: "Exported members" } as const;

export default async function AuditPage() {
  await requireAdmin("/admin/audit", "audit.view");
  return (
    <div className="space-y-6">
      <div><p className="label text-primary">People</p><h1 className="display mt-2 text-4xl sm:text-5xl">Audit log</h1>
        <p className="mt-2 text-muted-foreground">Who did what, from where. Newest first. Entries can&apos;t be edited.</p></div>
      <div className="overflow-x-auto rounded-2xl border bg-background">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Audit log</caption>
          <thead className="border-b bg-surface text-xs uppercase tracking-wider text-muted-foreground"><tr>
            <th scope="col" className="p-3">When</th><th scope="col" className="p-3">Who</th><th scope="col" className="p-3">Action</th><th scope="col" className="p-3">Device</th><th scope="col" className="p-3">IP</th><th scope="col" className="p-3">Location</th></tr></thead>
          <tbody className="divide-y">{store.audit.slice(0, 100).map((a) => (
            <tr key={a.id}>
              <td className="whitespace-nowrap p-3">{new Date(a.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" })}</td>
              <td className="p-3 font-semibold">{a.who}</td>
              <td className="p-3">{LABEL[a.action]}{a.detail && <span className="block text-xs text-muted-foreground">{a.detail}</span>}</td>
              <td className="p-3">{a.device}</td><td className="p-3 font-mono text-xs">{a.ip}</td><td className="p-3">{a.location}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
