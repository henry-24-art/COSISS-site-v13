import "server-only";
import { randomUUID } from "node:crypto";
import { localStamp } from "../format";
import { content } from "../content/store";
import { hashPassword, type EventRecord, type MembershipState, type UserRecord } from "../auth/user";
import { loadJson, registerSaver, scheduleSave } from "./persist";

/** RECORDS STORE for accounts, memberships, invoices, payments, bookings and applications, until the Go API exists.
 *  Starts empty, is kept on globalThis between requests, and is saved to .data/records.json after every change
 *  (lib/data/persist.ts), so nothing is lost on restart. Events live in the content store (lib/content/store.ts). */

export const MEMBERSHIP_FEE = 5000;
export const MEMBERSHIP_YEAR = { label: "2026/27", start: "2026-10-01", end: "2027-09-30" };

export type InvoiceStatus = "issued" | "overdue" | "paid" | "void";
export type Invoice = {
  number: string; userId: string; description: string; amount: number; status: InvoiceStatus;
  issuedOn: string; due: string; paidOn?: string; channel?: Channel; voidReason?: string; kind: "membership" | "renewal";
};

export type Channel = "Airtel Money" | "TNM Mpamba" | "Card" | "Online" | "Cash" | "Bank";
export type PaymentStatus = "successful" | "pending" | "failed" | "refunded" | "needs_review";
export type Payment = {
  ref: string; userId: string | null; payer: string; source: string; sourceKind: "membership" | "event" | "donation" | "other";
  eventId?: string; invoice?: string; amount: number; fee: number; channel: Channel; status: PaymentStatus; at: string; note?: string;
};

export type BookingStatus = "confirmed" | "awaiting_payment" | "applied" | "waitlisted" | "cancelled";
export type Booking = { id: string; eventId: string; userId: string; status: BookingStatus; ticketRef?: string; price: number; checkedIn: boolean; bookedOn: string };

export type Application = { id: string; userId: string; year: string; appliedOn: string; status: "invoice_issued" | "active" | "cancelled"; invoice: string; reason?: string };

/** A donation from anyone, signed in or not. `ref` is also the payment provider's tx_ref. */
export type DonorType = "student" | "non_student";
export type DonationStatus = "pending" | "paid" | "failed" | "cancelled";
export type Donation = {
  ref: string; name: string; phone: string; donorType: DonorType; occupation?: string; amount: number; currency: "MWK";
  status: DonationStatus; provider: "paychangu" | "manual"; createdAt: string; paidAt?: string; channel?: Channel;
  providerRef?: string; checkoutUrl?: string; paymentRef?: string; note?: string;
};

type Db = { users: UserRecord[]; invoices: Invoice[]; payments: Payment[]; events: EventRecord[]; bookings: Booking[]; applications: Application[]; donations: Donation[]; seq: { invoice: number; ticket: number; member: number; pay: number; donation: number } };

const g = globalThis as unknown as { __cosissDb?: Db };

const pad = (n: number, w = 5) => String(n).padStart(w, "0");
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (iso: string, days: number) => { const d = new Date(iso); d.setUTCDate(d.getUTCDate() + days); return isoDay(d); };

type Saved = Omit<Db, "events">;
const fromSaved = (saved: Partial<Saved> | null): Saved => ({
  users: saved?.users ?? [], invoices: saved?.invoices ?? [], payments: saved?.payments ?? [],
  bookings: saved?.bookings ?? [], applications: saved?.applications ?? [], donations: saved?.donations ?? [], // donations: added in v13
  seq: { invoice: 0, ticket: 1, member: 0, pay: 0, donation: 0, ...saved?.seq },
});

export const db: Db = (g.__cosissDb ??= { ...fromSaved(loadJson<Saved>("records")), events: [] });
// Events live in the content store, so the admin console, the portal and the public site all read the same list.
Object.defineProperty(db, "events", { get: () => content().events, configurable: true, enumerable: false });
db.donations ??= []; // an instance that was already running before donations existed
db.seq.donation ??= 0;
registerSaver(
  "records",
  () => ({ users: db.users, invoices: db.invoices, payments: db.payments, bookings: db.bookings, applications: db.applications, donations: db.donations, seq: db.seq } satisfies Saved),
  (v) => { Object.assign(db, fromSaved(v as Partial<Saved>)); }, // newer records saved by another server instance
);
/** Call after changing records outside the write functions below. */
export const saveRecords = scheduleSave;

/* ---------------- queries ---------------- */
export const userById = (id: string) => db.users.find((u) => u.id === id);
export const eventById = (id: string) => db.events.find((e) => e.id === id);
export const invoicesFor = (userId: string) => db.invoices.filter((i) => i.userId === userId);
export const paymentsFor = (userId: string) => db.payments.filter((p) => p.userId === userId);
export const bookingsFor = (userId: string) => db.bookings.filter((b) => b.userId === userId);
export const bookingsForEvent = (eventId: string) => db.bookings.filter((b) => b.eventId === eventId);
export const memberLike = (s: MembershipState) => s === "active" || s === "renewal_due";
/** REN-04: pending, grace and lapsed lock member-only features. Active and renewal due never do. */
export const isLocked = (s: MembershipState) => s === "pending" || s === "grace" || s === "lapsed" || s === "none";

export function outstandingFor(userId: string) {
  return invoicesFor(userId).filter((i) => i.status === "issued" || i.status === "overdue").sort((a, b) => a.due.localeCompare(b.due));
}

export function profileGaps(u: UserRecord): string[] {
  const gaps: string[] = [];
  if (!u.name.trim()) gaps.push("full name");
  if (!u.phone) gaps.push("phone number");
  if (!u.programme) gaps.push("programme");
  if (!u.department) gaps.push("department");
  if (u.studentStatus !== "non_student" && !u.yearOfStudy) gaps.push("year of study");
  if (!u.academicYear) gaps.push("academic year");
  if (!u.studentStatus) gaps.push("student status");
  return gaps;
}

export function priceFor(ev: EventRecord, state: MembershipState) {
  return (memberLike(state) ? ev.priceMember : ev.priceNonMember) ?? 0;
}

export function eventStats(eventId: string) {
  const list = bookingsForEvent(eventId);
  const confirmed = list.filter((b) => b.status === "confirmed");
  return {
    confirmed: confirmed.length,
    awaiting: list.filter((b) => b.status === "awaiting_payment").length,
    applied: list.filter((b) => b.status === "applied").length,
    cancelled: list.filter((b) => b.status === "cancelled").length,
    checkedIn: confirmed.filter((b) => b.checkedIn).length,
    income: db.payments.filter((p) => p.eventId === eventId && p.status === "successful").reduce((s, p) => s + p.amount, 0),
  };
}

/* ---------------- writes ---------------- */
const today = () => isoDay(new Date());

export function nextTicketRef() { return `TKT-${pad(db.seq.ticket++, 5)}`; }

export function nextMembershipNumber() { return `COS-${MEMBERSHIP_YEAR.start.slice(0, 4)}-${pad(++db.seq.member, 4)}`; }

/** Stands in for "PayChangu verified the payment": marks the invoice paid, records the payment and activates the membership (BIL-04). */
export function settleInvoice(number: string, channel: Channel, byUserId: string | null) {
  const inv = db.invoices.find((i) => i.number === number);
  if (!inv || (inv.status !== "issued" && inv.status !== "overdue")) return null;
  const u = userById(inv.userId)!;
  inv.status = "paid"; inv.paidOn = today(); inv.channel = channel;
  const online = channel !== "Cash" && channel !== "Bank";
  db.payments.unshift({ ref: `${online ? "PCH" : channel === "Cash" ? "CASH" : "BNK"}-${pad(++db.seq.pay, 6)}`, userId: u.id, payer: u.name, source: inv.description, sourceKind: "membership", invoice: inv.number, amount: inv.amount, fee: online ? 150 : 0, channel, status: "successful", at: localStamp(), note: byUserId && byUserId !== u.id ? "Recorded by the Treasurer" : "Verified with PayChangu" });
  u.membership = { state: "active", number: u.membership.number ?? nextMembershipNumber(), validUntil: MEMBERSHIP_YEAR.end, since: u.membership.since ?? 2026 };
  if (!u.roles.includes("member")) u.roles = [...u.roles.filter((r) => r !== "registered"), "member"];
  const app = db.applications.find((a) => a.invoice === inv.number);
  if (app) app.status = "active";
  scheduleSave();
  return inv;
}

export function applyForMembership(userId: string) {
  const u = userById(userId)!;
  const open = outstandingFor(userId)[0];
  if (open) return open;
  const number = `COS-INV-2026-${pad(++db.seq.invoice)}`;
  const inv: Invoice = { number, userId, description: `Membership ${MEMBERSHIP_YEAR.label}`, amount: MEMBERSHIP_FEE, status: "issued", issuedOn: today(), due: addDays(today(), 14), kind: "membership" };
  db.invoices.unshift(inv);
  db.applications.unshift({ id: `app-${userId}-${db.seq.invoice}`, userId, year: MEMBERSHIP_YEAR.label, appliedOn: today(), status: "invoice_issued", invoice: number });
  if (u.membership.state === "none") u.membership = { ...u.membership, state: "pending" };
  scheduleSave();
  return inv;
}

export function voidInvoice(number: string, reason: string) {
  const inv = db.invoices.find((i) => i.number === number);
  if (!inv || inv.status === "paid" || inv.status === "void") return null;
  inv.status = "void"; inv.voidReason = reason;
  const app = db.applications.find((a) => a.invoice === number);
  if (app) { app.status = "cancelled"; app.reason = reason; }
  const u = userById(inv.userId);
  if (u && u.membership.state === "pending" && outstandingFor(u.id).length === 0) u.membership = { ...u.membership, state: "none" };
  scheduleSave();
  return inv;
}

export function bookEvent(userId: string, eventId: string) {
  const ev = eventById(eventId);
  const u = userById(userId);
  if (!ev || !u) return { ok: false as const, message: "That event no longer exists." };
  if (ev.status !== "published") return { ok: false as const, message: "Registration for this event is closed." };
  if (ev.membersOnly && !memberLike(u.membership.state)) return { ok: false as const, message: "This event is for members. Pay your membership invoice to unlock it.", locked: true };
  const existing = db.bookings.find((b) => b.eventId === eventId && b.userId === userId && b.status !== "cancelled");
  if (existing) return { ok: true as const, booking: existing };
  if (eventStats(eventId).confirmed >= ev.capacity) return { ok: false as const, message: "This event is full." };
  const price = priceFor(ev, u.membership.state);
  const applying = ev.mode === "apply";
  // Free places are confirmed at once. Paid places wait for a verified payment (EVT-04, PAY-02) before a ticket is issued.
  const status: BookingStatus = applying ? "applied" : price > 0 ? "awaiting_payment" : "confirmed";
  const b: Booking = { id: `b-${eventId}-${userId}-${Date.now()}`, eventId, userId, price, checkedIn: false, bookedOn: today(), status, ticketRef: status === "confirmed" ? `TKT-${pad(db.seq.ticket++, 5)}` : undefined };
  db.bookings.push(b);
  scheduleSave();
  return { ok: true as const, booking: b };
}

export function createUser(input: { name: string; regNo?: string; username: string; email: string; password: string; associate?: boolean; roles?: UserRecord["roles"]; emailVerified?: boolean }) {
  const id = `u-${randomUUID().slice(0, 8)}`;
  const u: UserRecord = {
    id, name: input.name, regNo: input.regNo, username: input.username, email: input.email, emailVerified: input.emailVerified ?? false, phone: "",
    programme: "", department: "", yearOfStudy: null, studentStatus: input.associate ? "non_student" : undefined, roles: input.roles ?? ["registered"], membership: { state: "none" }, createdAt: today(),
    ...hashPassword(input.password),
  };
  db.users.push(u);
  scheduleSave();
  return u;
}
