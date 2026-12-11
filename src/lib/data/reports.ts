import "server-only";
import type { MembershipState } from "../auth/user";
import { MEMBERSHIP_YEAR, db, type Payment } from "./db";

/** Numbers for the admin dashboards (ANL-01, FIN-01, FIN-10). Computed from the in-memory store on every request. */

export const STATE_ORDER: MembershipState[] = ["active", "renewal_due", "grace", "lapsed", "pending", "alumni", "none"];
export const STATE_LABEL: Record<MembershipState, string> = { active: "Active", renewal_due: "Renewal due", grace: "In grace", lapsed: "Lapsed", pending: "Pending payment", alumni: "Alumni", none: "Not a member" };
export const STATE_COLOR: Record<MembershipState, string> = { active: "#1f8a5b", renewal_due: "#d6aa28", grace: "#e08a1e", lapsed: "#c2412d", pending: "#b88a14", alumni: "#315caa", none: "#9aa0aa" };

/** People on the register: everyone except staff-only accounts that never joined. */
export const register = () => db.users.filter((u) => u.membership.state !== "none" || u.roles.includes("registered"));

export function membershipCounts() {
  const counts = Object.fromEntries(STATE_ORDER.map((s) => [s, 0])) as Record<MembershipState, number>;
  for (const u of register()) counts[u.membership.state]++;
  return counts;
}

export function countBy<T>(list: T[], key: (t: T) => string) {
  const m = new Map<string, number>();
  for (const x of list) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
}

/** New members per month over the last 6 months, from first paid membership invoices. */
export function newMembersByMonth(months = 6) {
  const firstPaid = new Map<string, string>();
  for (const i of db.invoices) if (i.status === "paid" && i.paidOn && (!firstPaid.has(i.userId) || i.paidOn < firstPaid.get(i.userId)!)) firstPaid.set(i.userId, i.paidOn);
  return lastMonths(months).map(({ key, label }) => ({ label, value: [...firstPaid.values()].filter((d) => d.startsWith(key)).length }));
}

export function lastMonths(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - k), 1));
    return { key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) };
  });
}

export type Period = "month" | "last-month" | "year" | "all";
export const PERIOD_LABEL: Record<Period, string> = { month: "This month", "last-month": "Last month", year: `Membership year ${MEMBERSHIP_YEAR.label}`, all: "All time" };

export function periodRange(p: Period): [string, string] {
  const now = new Date();
  const ym = (y: number, m: number) => new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  if (p === "month") return [ym(now.getUTCFullYear(), now.getUTCMonth()), "9999"];
  if (p === "last-month") return [ym(now.getUTCFullYear(), now.getUTCMonth() - 1), ym(now.getUTCFullYear(), now.getUTCMonth())];
  if (p === "year") return [MEMBERSHIP_YEAR.start, `${MEMBERSHIP_YEAR.end}T23:59`];
  return ["0000", "9999"];
}

export const inPeriod = (p: Payment, [from, to]: [string, string]) => p.at >= from && p.at < to;

/** US-FIN-01: money received = successful payments; refunds shown separately; channel totals add up to money received. */
export function financeSummary(period: Period) {
  const range = periodRange(period);
  const list = db.payments.filter((p) => inPeriod(p, range));
  const ok = list.filter((p) => p.status === "successful");
  const sum = (xs: Payment[]) => xs.reduce((s, p) => s + p.amount, 0);
  const invoiced = db.invoices.filter((i) => i.status !== "void" && i.issuedOn >= range[0] && i.issuedOn < range[1]).reduce((s, i) => s + i.amount, 0);
  const outstanding = db.invoices.filter((i) => i.status === "issued" || i.status === "overdue");
  const yearInv = db.invoices.filter((i) => i.description.endsWith(MEMBERSHIP_YEAR.label) && i.status !== "void");
  return {
    received: sum(ok),
    fees: ok.reduce((s, p) => s + p.fee, 0),
    refunded: sum(list.filter((p) => p.status === "refunded")),
    invoiced,
    count: ok.length,
    pending: list.filter((p) => p.status === "pending"),
    failed: list.filter((p) => p.status === "failed"),
    review: list.filter((p) => p.status === "needs_review"),
    bySource: countSum(ok, (p) => (p.sourceKind === "membership" ? "Membership fees" : p.sourceKind === "event" ? p.source : p.sourceKind === "donation" ? "Donations" : "Sponsorships and other income")),
    byChannel: countSum(ok, (p) => p.channel),
    outstandingTotal: outstanding.reduce((s, i) => s + i.amount, 0),
    outstandingCount: outstanding.length,
    collectionRate: yearInv.length ? yearInv.filter((i) => i.status === "paid").length / yearInv.length : 0,
    list,
  };
}

function countSum(list: Payment[], key: (p: Payment) => string) {
  const m = new Map<string, number>();
  for (const p of list) m.set(key(p), (m.get(key(p)) ?? 0) + p.amount);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
}

export function incomeByMonth(months = 6) {
  return lastMonths(months).map(({ key, label }, i, arr) => ({
    label, highlight: i === arr.length - 1,
    value: db.payments.filter((p) => p.status === "successful" && p.at.startsWith(key)).reduce((s, p) => s + p.amount, 0),
  }));
}

/** MEM-09: one filter object for the register, used by the list and by the CSV export so they always match. */
export type RegisterFilter = { q: string; status: string; programme: string; joined: string };
export function filterRegister(f: RegisterFilter) {
  const q = f.q.trim().toLowerCase();
  return register()
    .filter((u) => (!f.status || (f.status === "active" ? u.membership.state === "active" || u.membership.state === "renewal_due" : u.membership.state === f.status)))
    .filter((u) => !f.programme || u.programme.startsWith(f.programme))
    .filter((u) => !f.joined || String(u.membership.since ?? "") === f.joined)
    .filter((u) => !q || u.name.toLowerCase().includes(q) || (u.regNo ?? "").toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.membership.number ?? "").toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type InvoiceFilter = { q: string; status: string; year: string; programme: string };
export function filterInvoices(f: InvoiceFilter) {
  const q = f.q.trim().toLowerCase();
  return db.invoices.filter((i) => {
    const u = db.users.find((x) => x.id === i.userId);
    if (f.status === "open" ? !(i.status === "issued" || i.status === "overdue") : f.status && i.status !== f.status) return false;
    if (f.year && !i.description.endsWith(f.year)) return false;
    if (f.programme && !u?.programme.startsWith(f.programme)) return false;
    if (q && !i.number.toLowerCase().includes(q) && !u?.name.toLowerCase().includes(q)) return false;
    return true;
  });
}

export type PaymentFilter = { status: string; source: string; channel: string; period: Period };
export function filterPayments(f: PaymentFilter) {
  const range = periodRange(f.period);
  return db.payments.filter((p) => inPeriod(p, range) && (!f.status || p.status === f.status) && (!f.source || p.sourceKind === f.source) && (!f.channel || p.channel === f.channel));
}
