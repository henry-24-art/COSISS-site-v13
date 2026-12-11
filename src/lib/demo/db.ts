import "server-only";
import { SEED_EVENTS, SEED_USERS, generatedUsers, hashPassword, type MembershipState, type SampleEvent, type SampleUser } from "../auth/sample-data";

/** IN-MEMORY DATABASE for the prototype. Seeded once from lib/auth/sample-data.ts, kept on globalThis so it survives
 *  hot reloads, and lost when the server restarts. Every portal and admin screen reads from here, and the demo
 *  actions (pay an invoice, book an event, sign up) write here. The Go API replaces all of it. */

export const MEMBERSHIP_FEE = 5000;
export const MEMBERSHIP_YEAR = { label: "2026/27", start: "2026-10-01", end: "2027-09-30" };

export type InvoiceStatus = "issued" | "overdue" | "paid" | "void";
export type Invoice = {
  number: string; userId: string; description: string; amount: number; status: InvoiceStatus;
  issuedOn: string; due: string; paidOn?: string; channel?: Channel; voidReason?: string; kind: "membership" | "renewal";
};

export type Channel = "Airtel Money" | "TNM Mpamba" | "Card" | "Cash" | "Bank";
export type PaymentStatus = "successful" | "pending" | "failed" | "refunded" | "needs_review";
export type Payment = {
  ref: string; userId: string | null; payer: string; source: string; sourceKind: "membership" | "event" | "other";
  eventId?: string; invoice?: string; amount: number; fee: number; channel: Channel; status: PaymentStatus; at: string; note?: string;
};

export type BookingStatus = "confirmed" | "awaiting_payment" | "applied" | "waitlisted" | "cancelled";
export type Booking = { id: string; eventId: string; userId: string; status: BookingStatus; ticketRef?: string; price: number; checkedIn: boolean; bookedOn: string };

export type Application = { id: string; userId: string; year: string; appliedOn: string; status: "invoice_issued" | "active" | "cancelled"; invoice: string; reason?: string };

type Db = { users: SampleUser[]; invoices: Invoice[]; payments: Payment[]; events: SampleEvent[]; bookings: Booking[]; applications: Application[]; seq: { invoice: number; ticket: number; member: number; pay: number } };

const g = globalThis as unknown as { __cosissDb?: Db };

function rng(seed: number) { let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pad = (n: number, w = 5) => String(n).padStart(w, "0");
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (iso: string, days: number) => { const d = new Date(iso); d.setUTCDate(d.getUTCDate() + days); return isoDay(d); };
const CHANNELS: Channel[] = ["Airtel Money", "Airtel Money", "TNM Mpamba", "TNM Mpamba", "Airtel Money", "Card", "Cash", "Bank"];

function seed(): Db {
  const r = rng(77);
  const users = [...SEED_USERS, ...generatedUsers()];
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const applications: Application[] = [];
  let inv = 30, pay = 1000;

  const addPaid = (u: SampleUser, year: string, issued: string, paidOn: string, kind: Invoice["kind"] = "membership") => {
    const channel = CHANNELS[Math.floor(r() * CHANNELS.length)];
    const number = `COS-INV-${year.slice(0, 4)}-${pad(++inv)}`;
    invoices.push({ number, userId: u.id, description: `Membership ${year}`, amount: MEMBERSHIP_FEE, status: "paid", issuedOn: issued, due: addDays(issued, 14), paidOn, channel, kind });
    const online = channel !== "Cash" && channel !== "Bank";
    payments.push({ ref: `${online ? "PCH" : channel === "Cash" ? "CASH" : "BNK"}-${pad(++pay, 6)}`, userId: u.id, payer: u.name, source: `Membership ${year}`, sourceKind: "membership", invoice: number, amount: MEMBERSHIP_FEE, fee: online ? 150 : 0, channel, status: "successful", at: `${paidOn}T${String(8 + Math.floor(r() * 10)).padStart(2, "0")}:${String(Math.floor(r() * 59)).padStart(2, "0")}` });
    return number;
  };
  const addOpen = (u: SampleUser, year: string, issued: string, status: "issued" | "overdue", kind: Invoice["kind"] = "membership") => {
    const number = `COS-INV-${year.slice(0, 4)}-${pad(++inv)}`;
    invoices.push({ number, userId: u.id, description: `Membership ${year}`, amount: MEMBERSHIP_FEE, status, issuedOn: issued, due: addDays(issued, 14), kind });
    return number;
  };

  for (const u of users) {
    const s: MembershipState = u.membership.state;
    const since = u.membership.since ?? 2026;
    // History: one paid invoice per earlier year the person was a member.
    for (let y = since; y < 2026; y++) {
      if (s === "pending" || s === "none") break;
      const year = `${y}/${String((y + 1) % 100).padStart(2, "0")}`;
      const issued = `${y}-10-0${1 + Math.floor(r() * 5)}`;
      addPaid(u, year, issued, addDays(issued, Math.floor(r() * 20)));
    }
    const issued = `2026-10-${String(1 + Math.floor(r() * 20)).padStart(2, "0")}`;
    if (s === "active" || s === "renewal_due") {
      const paidOn = addDays(issued, Math.floor(r() * 50));
      const number = addPaid(u, "2026/27", issued, paidOn > "2026-12-10" ? "2026-12-09" : paidOn);
      if (since === 2026) applications.push({ id: `app-${u.id}`, userId: u.id, year: "2026/27", appliedOn: issued, status: "active", invoice: number });
      if (s === "renewal_due") addOpen(u, "2027/28", "2026-12-01", "issued", "renewal");
    } else if (s === "grace" || s === "lapsed") {
      addOpen(u, "2026/27", "2026-09-01", "overdue", "renewal");
    } else if (s === "pending") {
      const applied = u.id === "u-002" ? "2026-12-06" : `2026-${r() > 0.5 ? "11" : "12"}-${String(1 + Math.floor(r() * 9)).padStart(2, "0")}`;
      const number = addOpen(u, "2026/27", applied, applied < "2026-11-27" ? "overdue" : "issued");
      applications.push({ id: `app-${u.id}`, userId: u.id, year: "2026/27", appliedOn: applied, status: "invoice_issued", invoice: number });
    }
  }
  // Two cancelled applications (MEM-11), their invoices voided.
  for (const u of users.filter((x) => x.membership.state === "none").slice(0, 2)) {
    const number = addOpen(u, "2026/27", "2026-10-20", "issued");
    const i = invoices.find((x) => x.number === number)!;
    i.status = "void"; i.voidReason = "Not a MUBAS student and not an alumnus (sample).";
    applications.push({ id: `app-${u.id}`, userId: u.id, year: "2026/27", appliedOn: "2026-10-20", status: "cancelled", invoice: number, reason: i.voidReason });
  }

  // Event bookings and ticket payments.
  const events = SEED_EVENTS.map((e) => ({ ...e }));
  const bookings: Booking[] = [];
  let tkt = 1;
  const plan: Record<string, number> = { "e-1": 46, "e-2": 31, "e-3": 58, "e-4": 52 };
  const eligible = users.filter((u) => !u.ban);
  for (const ev of events) {
    const n = plan[ev.id] ?? 0;
    for (let k = 0; k < n; k++) {
      const u = eligible[(k * 5 + ev.id.charCodeAt(2)) % eligible.length];
      if (bookings.some((b) => b.eventId === ev.id && b.userId === u.id)) continue;
      if (ev.membersOnly && !["active", "renewal_due"].includes(u.membership.state)) continue;
      const member = ["active", "renewal_due"].includes(u.membership.state);
      const price = (member ? ev.priceMember : ev.priceNonMember) ?? 0;
      const unpaid = ev.id === "e-1" && k % 9 === 4;
      const status: BookingStatus = ev.mode === "apply" && k % 7 === 3 ? "applied" : unpaid ? "awaiting_payment" : k % 23 === 11 ? "cancelled" : "confirmed";
      const raw = addDays(ev.date.slice(0, 10), -Math.floor(2 + r() * 25));
      const day = raw > "2026-12-10" ? addDays("2026-12-10", -Math.floor(r() * 9)) : raw; // nothing booked in the future
      bookings.push({ id: `b-${ev.id}-${k}`, eventId: ev.id, userId: u.id, status, price, ticketRef: status === "confirmed" ? `TKT-${pad(tkt++, 5)}` : undefined, checkedIn: ev.status === "past" && status === "confirmed" && r() > 0.17, bookedOn: day });
      if (price > 0 && (status === "confirmed" || status === "cancelled")) {
        const channel = CHANNELS[Math.floor(r() * 6)];
        payments.push({ ref: `PCH-${pad(++pay, 6)}`, userId: u.id, payer: u.name, source: ev.title, sourceKind: "event", eventId: ev.id, amount: price, fee: Math.round(price * 0.03), channel, status: status === "cancelled" ? "refunded" : "successful", at: `${day}T${String(9 + Math.floor(r() * 9)).padStart(2, "0")}:15` });
      }
    }
  }
  // Make sure the demo member has tickets to show.
  for (const [eventId, userId] of [["e-2", "u-001"], ["e-1", "u-003"], ["e-4", "u-001"]] as const) {
    if (!bookings.some((b) => b.eventId === eventId && b.userId === userId)) {
      const ev = events.find((e) => e.id === eventId)!;
      bookings.push({ id: `b-${eventId}-${userId}`, eventId, userId, status: "confirmed", price: ev.priceMember ?? 0, ticketRef: `TKT-${pad(tkt++, 5)}`, checkedIn: ev.status === "past", bookedOn: addDays(ev.date.slice(0, 10), -6) });
    }
  }
  // A few payments that went wrong, for the Treasurer's lists.
  const some = (i: number) => users[10 + i];
  payments.push(
    { ref: `PCH-${pad(++pay, 6)}`, userId: some(1).id, payer: some(1).name, source: "Membership 2026/27", sourceKind: "membership", amount: MEMBERSHIP_FEE, fee: 0, channel: "Airtel Money", status: "failed", at: "2026-12-08T10:42", note: "Wallet PIN timeout" },
    { ref: `PCH-${pad(++pay, 6)}`, userId: some(2).id, payer: some(2).name, source: "Membership 2026/27", sourceKind: "membership", amount: MEMBERSHIP_FEE, fee: 0, channel: "TNM Mpamba", status: "pending", at: "2026-12-10T16:05" },
    { ref: `PCH-${pad(++pay, 6)}`, userId: some(3).id, payer: some(3).name, source: "COSISS Hackathon 2027", sourceKind: "event", eventId: "e-1", amount: 3000, fee: 90, channel: "Airtel Money", status: "needs_review", at: "2026-12-09T21:30", note: "Paid after the 30-minute place hold expired" },
    { ref: `OTH-${pad(++pay, 6)}`, userId: null, payer: "Blantyre Tech Hub (sponsor)", source: "Sponsorship: Hackathon 2027", sourceKind: "other", amount: 150000, fee: 0, channel: "Bank", status: "successful", at: "2026-12-04T11:00" },
  );
  payments.sort((a, b) => b.at.localeCompare(a.at));
  invoices.sort((a, b) => b.issuedOn.localeCompare(a.issuedOn));
  return { users, invoices, payments, events, bookings, applications, seq: { invoice: inv, ticket: tkt, member: 300, pay } };
}

export const db: Db = (g.__cosissDb ??= seed());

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

export function profileGaps(u: SampleUser): string[] {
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

export function priceFor(ev: SampleEvent, state: MembershipState) {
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

/* ---------------- writes (demo only) ---------------- */
const today = () => isoDay(new Date());

export function nextMembershipNumber() { return `COS-2026-${pad(++db.seq.member, 4)}`; }

/** Stands in for "PayChangu verified the payment": marks the invoice paid, records the payment and activates the membership (BIL-04). */
export function settleInvoice(number: string, channel: Channel, byUserId: string | null) {
  const inv = db.invoices.find((i) => i.number === number);
  if (!inv || (inv.status !== "issued" && inv.status !== "overdue")) return null;
  const u = userById(inv.userId)!;
  inv.status = "paid"; inv.paidOn = today(); inv.channel = channel;
  const online = channel !== "Cash" && channel !== "Bank";
  db.payments.unshift({ ref: `${online ? "PCH" : channel === "Cash" ? "CASH" : "BNK"}-${pad(++db.seq.pay, 6)}`, userId: u.id, payer: u.name, source: inv.description, sourceKind: "membership", invoice: inv.number, amount: inv.amount, fee: online ? 150 : 0, channel, status: "successful", at: new Date().toISOString().slice(0, 16), note: byUserId && byUserId !== u.id ? "Recorded by the Treasurer" : "Demo payment" });
  u.membership = { state: "active", number: u.membership.number ?? nextMembershipNumber(), validUntil: MEMBERSHIP_YEAR.end, since: u.membership.since ?? 2026 };
  if (!u.roles.includes("member")) u.roles = [...u.roles.filter((r) => r !== "registered"), "member"];
  const app = db.applications.find((a) => a.invoice === inv.number);
  if (app) app.status = "active";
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
  const b: Booking = { id: `b-${eventId}-${userId}-${Date.now()}`, eventId, userId, price, checkedIn: false, bookedOn: today(), status: applying ? "applied" : "confirmed", ticketRef: applying ? undefined : `TKT-${pad(db.seq.ticket++, 5)}` };
  db.bookings.push(b);
  if (!applying && price > 0) {
    db.payments.unshift({ ref: `PCH-${pad(++db.seq.pay, 6)}`, userId, payer: u.name, source: ev.title, sourceKind: "event", eventId, amount: price, fee: Math.round(price * 0.03), channel: "Airtel Money", status: "successful", at: new Date().toISOString().slice(0, 16), note: "Demo payment" });
  }
  return { ok: true as const, booking: b };
}

export function createUser(input: { name: string; regNo?: string; username: string; email: string; password: string }) {
  const id = `u-${pad(db.users.length + 100, 3)}`;
  const u: SampleUser = {
    id, name: input.name, regNo: input.regNo, username: input.username, email: input.email, emailVerified: false, phone: "",
    programme: "", department: "", yearOfStudy: null, roles: ["registered"], membership: { state: "none" }, createdAt: today(),
    ...hashPassword(input.password),
  };
  db.users.push(u);
  return u;
}
