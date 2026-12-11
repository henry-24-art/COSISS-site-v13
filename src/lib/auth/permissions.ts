/** ROLES AND PERMISSIONS (PRD 6.12, "Spatie-style"): permissions are named actions, roles are named sets of them.
 *  A person can hold several roles. Later this list is edited in the admin console; for now it is code. */

export const ROLES = ["super_admin", "admin", "executive", "treasurer", "member", "registered"] as const;
export type RoleId = (typeof ROLES)[number];

export const PERMISSIONS = [
  "admin.access", "members.view", "members.export", "audit.view", "finance.view",
  "events.manage", "content.edit", "analytics.view", "settings.manage", "users.manage", "invoices.void", "payments.record",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_LABEL: Record<RoleId, string> = {
  super_admin: "Super admin", admin: "Admin", executive: "Executive", treasurer: "Treasurer", member: "Member", registered: "Registered user",
};

export const ROLE_PERMISSIONS: Record<RoleId, readonly Permission[]> = {
  super_admin: PERMISSIONS, // always has every permission (ACL-05)
  admin: ["admin.access", "members.view", "members.export", "audit.view", "events.manage", "content.edit", "analytics.view", "settings.manage", "users.manage", "invoices.void"],
  executive: ["admin.access", "content.edit", "events.manage", "analytics.view"],
  treasurer: ["admin.access", "finance.view", "members.view", "analytics.view", "invoices.void", "payments.record"],
  member: [],
  registered: [],
};

export function permissionsFor(roles: readonly RoleId[]): Permission[] {
  return PERMISSIONS.filter((p) => roles.some((r) => ROLE_PERMISSIONS[r].includes(p)));
}
