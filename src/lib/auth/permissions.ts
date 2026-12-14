/** ROLES AND PERMISSIONS (PRD 6.12, "Spatie-style"): permissions are named actions, roles are named sets of them.
 *  A person can hold several roles, and any number of people can hold the same role (two people can run the
 *  events portal, for example). Roles are given from a person's page in the admin console. */

export const ROLES = ["super_admin", "admin", "executive", "events_director", "publicity_secretary", "treasurer", "member", "registered"] as const;
export type RoleId = (typeof ROLES)[number];

export const PERMISSIONS = [
  "admin.access", "members.view", "members.export", "audit.view", "finance.view",
  "events.manage", "calendar.manage", "news.manage", "media.manage", "content.edit",
  "analytics.view", "settings.manage", "users.manage", "invoices.void", "payments.record", "tickets.record",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABEL: Record<Permission, string> = {
  "admin.access": "Open the staff portal", "members.view": "See the member register", "members.export": "Export members",
  "audit.view": "See the audit log", "finance.view": "See finance and invoices",
  "events.manage": "Create and publish events, see bookings", "calendar.manage": "Publish calendar dates",
  "news.manage": "Post news and announcements", "media.manage": "Upload pictures and run the gallery", "content.edit": "Edit website pages and theme",
  "analytics.view": "See analytics", "settings.manage": "Change site settings", "users.manage": "Manage users and roles", "invoices.void": "Void invoices", "payments.record": "Record cash and bank payments",
  "tickets.record": "Record event ticket payments only",
};

export const ROLE_LABEL: Record<RoleId, string> = {
  super_admin: "Super admin", admin: "Admin", executive: "Executive", events_director: "Events director", publicity_secretary: "Publicity secretary",
  treasurer: "Treasurer", member: "Member", registered: "Registered user",
};

export const ROLE_PERMISSIONS: Record<RoleId, readonly Permission[]> = {
  super_admin: PERMISSIONS, // always has every permission (ACL-05)
  admin: ["admin.access", "members.view", "members.export", "audit.view", "calendar.manage", "news.manage", "media.manage", "content.edit", "analytics.view", "settings.manage", "users.manage", "invoices.void"],
  executive: ["admin.access", "calendar.manage", "news.manage", "media.manage", "analytics.view"],
  // Chooses the dates: events and the calendar. Published dates show on the website and in the member portal.
  events_director: ["admin.access", "events.manage", "calendar.manage", "tickets.record"],
  // Announcements, news and pictures.
  publicity_secretary: ["admin.access", "news.manage", "media.manage"],
  treasurer: ["admin.access", "finance.view", "members.view", "analytics.view", "invoices.void", "payments.record"],
  member: [],
  registered: [],
};

/** Roles given from the admin console. Member and Registered follow from the membership itself. */
export const STAFF_ROLES = ["super_admin", "admin", "executive", "events_director", "publicity_secretary", "treasurer"] as const satisfies readonly RoleId[];

export function permissionsFor(roles: readonly RoleId[]): Permission[] {
  return PERMISSIONS.filter((p) => roles.some((r) => ROLE_PERMISSIONS[r].includes(p)));
}

/** What the staff portal is called for this person: one role's own desk, or the full console. */
export function portalName(roles: readonly RoleId[]): string {
  if (roles.includes("super_admin") || roles.includes("admin")) return "Admin";
  const staff = STAFF_ROLES.filter((r) => roles.includes(r));
  if (staff.length === 1) return { executive: "Executive", events_director: "Events portal", publicity_secretary: "Publicity portal", treasurer: "Treasurer" }[staff[0] as "executive"] ?? "Staff";
  return "Staff portal";
}
