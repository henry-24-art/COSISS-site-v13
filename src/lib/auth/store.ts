import "server-only";

/** In-memory stand-in for the database tables this prototype needs: the audit log, failed sign-in counters and
 *  per-user session versions ("sign out of all devices"). It lives on globalThis so it survives hot reloads,
 *  but it resets when the server restarts. The Go API replaces all of it (audit_logs, rate limiter, sessions). */

export type AuditAction =
  | "sign_in" | "sign_in_failed" | "sign_in_blocked" | "sign_in_banned" | "sign_out" | "sign_out_all" | "sign_up"
  | "password_reset_requested" | "email_verified" | "email_verification_sent" | "profile_updated" | "membership_applied" | "payment" | "event_booked"
  | "invoice_voided" | "payment_recorded" | "ticket_payment_recorded" | "content_saved" | "content_deleted" | "media_uploaded" | "export_members" | "export_payments" | "export_invoices" | "export_audit";

/** Plain-language names for audit actions, shared by every screen that lists them. */
export const ACTION_LABEL: Record<AuditAction, string> = {
  sign_in: "Signed in", sign_in_failed: "Failed sign-in", sign_in_blocked: "Blocked (too many attempts)", sign_in_banned: "Refused (suspended)",
  sign_out: "Signed out", sign_out_all: "Signed out of all devices", sign_up: "Created an account", password_reset_requested: "Asked for a password reset",
  email_verified: "Verified email", email_verification_sent: "Asked for a new verification link", profile_updated: "Updated profile", membership_applied: "Applied for membership", payment: "Paid an invoice",
  event_booked: "Booked an event", invoice_voided: "Voided an invoice", payment_recorded: "Recorded an offline payment", ticket_payment_recorded: "Recorded a ticket payment",
  content_saved: "Saved website content", content_deleted: "Deleted website content", media_uploaded: "Uploaded an image",
  export_members: "Exported members", export_payments: "Exported payments", export_invoices: "Exported invoices", export_audit: "Exported the audit log",
};

export type AuditEntry = {
  id: string; at: number; userId: string | null; who: string; action: AuditAction;
  ip: string; device: string; location: string; detail?: string;
};

type Store = { audit: AuditEntry[]; attempts: Map<string, number[]>; versions: Map<string, number> };
const g = globalThis as unknown as { __cosissStore?: Store };

function seed(): Store {
  const now = Date.now();
  const sample = (mins: number, userId: string | null, who: string, action: AuditAction, ip: string, device: string, detail?: string): AuditEntry => ({
    id: crypto.randomUUID(), at: now - mins * 60_000, userId, who, action, ip, device, location: "Blantyre, MW (sample)", detail,
  });
  return {
    audit: [
      sample(14, "u-001", "Chikondi Banda", "sign_in", "196.216.10.21", "Chrome on Android"),
      sample(55, null, "unknown@example.com", "sign_in_failed", "41.70.5.77", "Firefox on Windows", "Unknown account"),
      sample(130, "u-004", "Tadala Mwale", "sign_in", "196.216.10.44", "Edge on Windows"),
      sample(260, "u-003", "Kondwani Chirwa", "sign_in", "196.216.10.9", "Chrome on Windows"),
    ].sort((a, b) => b.at - a.at),
    attempts: new Map(),
    versions: new Map(),
  };
}

export const store: Store = (g.__cosissStore ??= seed());

export function record(entry: Omit<AuditEntry, "id" | "at" | "location"> & { location?: string }) {
  store.audit.unshift({ id: crypto.randomUUID(), at: Date.now(), location: "Unknown", ...entry });
  if (store.audit.length > 500) store.audit.length = 500;
}

/* ---- AUTH-07: 5 failed sign-ins per 15 minutes, per account and per IP ---- */
const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 5;

function recent(key: string) {
  const list = (store.attempts.get(key) ?? []).filter((t) => Date.now() - t < WINDOW_MS);
  store.attempts.set(key, list);
  return list;
}
export function checkLimit(keys: string[]): { blocked: false } | { blocked: true; retryMinutes: number } {
  let wait = 0;
  for (const k of keys) {
    const list = recent(k);
    if (list.length >= MAX_FAILURES) wait = Math.max(wait, WINDOW_MS - (Date.now() - list[0]));
  }
  return wait > 0 ? { blocked: true, retryMinutes: Math.max(1, Math.ceil(wait / 60_000)) } : { blocked: false };
}
export function noteFailure(keys: string[]) { for (const k of keys) store.attempts.set(k, [...recent(k), Date.now()]); }
export function clearFailures(key: string) { store.attempts.delete(key); }

export function sessionVersion(userId: string) { return store.versions.get(userId) ?? 0; }
export function bumpSessionVersion(userId: string) { store.versions.set(userId, sessionVersion(userId) + 1); }

/** "Chrome on Android" from a user-agent string (AUD-01). */
export function describeDevice(ua: string): string {
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown device";
  return `${browser} on ${os}`;
}

/** AUD-04: failed sign-ins in the last 24 hours (the admin dashboard flags them). */
export function recentFailures(hours = 24) {
  const since = Date.now() - hours * 3_600_000;
  return store.audit.filter((a) => a.action === "sign_in_failed" && a.at > since);
}
