import { Check, Minus } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { PERMISSIONS, ROLES, ROLE_LABEL, ROLE_PERMISSIONS } from "../../../lib/auth/permissions";
import { db } from "../../../lib/demo/db";
import { PageHeader } from "../../../components/dash/ui";

const PERM_LABEL: Record<string, string> = {
  "admin.access": "Open the admin console", "members.view": "See the member register", "members.export": "Export members",
  "audit.view": "See the audit log", "finance.view": "See finance and invoices", "events.manage": "Manage events", "content.edit": "Edit website content",
  "analytics.view": "See analytics", "settings.manage": "Change site settings", "users.manage": "Manage users and roles", "invoices.void": "Void invoices", "payments.record": "Record cash and bank payments",
};

/** Roles and permissions (ACL-01, ACL-04, ACL-05), read-only for now: the matrix the server enforces today.
 *  Editing roles from this screen comes with the API, where changes are audited and take effect at once. */
export default async function RolesPage() {
  await requireAdmin("/admin/roles", "users.manage");
  const holders = (r: string) => db.users.filter((u) => u.roles.includes(r as never)).length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Roles and permissions" description="Roles are named sets of permissions. A person can hold several. Super admin always has everything." />
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <caption className="sr-only">Which permissions each role has</caption>
          <thead className="border-b bg-surface text-xs font-semibold text-muted-foreground"><tr><th scope="col" className="p-3 text-left">Permission</th>{ROLES.map((r) => <th key={r} scope="col" className="p-3 text-center">{ROLE_LABEL[r]}<span className="block font-normal">{holders(r)} people</span></th>)}</tr></thead>
          <tbody className="divide-y">{PERMISSIONS.map((p) => (
            <tr key={p}><th scope="row" className="p-3 text-left font-semibold">{PERM_LABEL[p]}<span className="block font-mono text-[11px] font-normal text-muted-foreground">{p}</span></th>
              {ROLES.map((r) => <td key={r} className="p-3 text-center">{ROLE_PERMISSIONS[r].includes(p) ? <Check className="mx-auto size-5 text-emerald-700" aria-label="Yes" /> : <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label="No" />}</td>)}</tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
