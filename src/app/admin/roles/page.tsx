import { Check, Minus } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import Link from "next/link";
import { PERMISSIONS, PERMISSION_LABEL, ROLES, ROLE_LABEL, ROLE_PERMISSIONS, STAFF_ROLES } from "../../../lib/auth/permissions";
import { db } from "../../../lib/data/db";
import { PageHeader, Panel } from "../../../components/dash/ui";

/** Roles and permissions (ACL-01, ACL-04, ACL-05): the matrix the server enforces, and who holds a staff role.
 *  Roles are given from a person's page in the member register (Roles tab); changes are audited and apply at once. */
export default async function RolesPage() {
  await requireAdmin("/admin/roles", "users.manage");
  const holders = (r: string) => db.users.filter((u) => u.roles.includes(r as never)).length;
  const staff = db.users.filter((u) => u.roles.some((r) => (STAFF_ROLES as readonly string[]).includes(r)));
  return (
    <div className="space-y-10">
      <PageHeader title="Roles and permissions" description="Roles are named sets of permissions. A person can hold several. To give someone a role, open them in the member register and use the Roles tab." />
      <Panel title="People with a staff role">
        <ul className="divide-y">{staff.map((u) => (
          <li key={u.id} className="flex flex-wrap items-baseline justify-between gap-3 py-3 text-sm">
            <Link href={`/admin/members/${u.id}?tab=roles`} className="font-semibold text-primary hover:underline">{u.name}</Link>
            <span className="text-muted-foreground">{u.roles.filter((r) => r !== "member" && r !== "registered").map((r) => ROLE_LABEL[r]).join(", ")}</span>
          </li>))}</ul>
      </Panel>
      <div className="overflow-x-auto border-y">
        <table className="w-full min-w-[820px] text-sm">
          <caption className="sr-only">Which permissions each role has</caption>
          <thead className="border-b border-foreground/80 text-xs font-semibold text-muted-foreground"><tr><th scope="col" className="p-3 text-left">Permission</th>{ROLES.map((r) => <th key={r} scope="col" className="p-3 text-center">{ROLE_LABEL[r]}<span className="block font-normal">{holders(r)} people</span></th>)}</tr></thead>
          <tbody className="divide-y">{PERMISSIONS.map((p) => (
            <tr key={p}><th scope="row" className="p-3 text-left font-semibold">{PERMISSION_LABEL[p]}<span className="block text-[11px] font-normal text-muted-foreground">{p}</span></th>
              {ROLES.map((r) => <td key={r} className="p-3 text-center">{ROLE_PERMISSIONS[r].includes(p) ? <Check className="mx-auto size-5 text-emerald-700" aria-label="Yes" /> : <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label="No" />}</td>)}</tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
