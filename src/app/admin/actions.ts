"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../lib/auth/dal";
import { describeDevice, record } from "../../lib/auth/store";
import { localStamp } from "../../lib/format";
import { db, nextTicketRef, saveRecords, settleInvoice, userById, voidInvoice, type Channel } from "../../lib/data/db";
import { ROLE_LABEL, STAFF_ROLES, type RoleId } from "../../lib/auth/permissions";
import { donationByRef, markDonationPaid, setDonationStatus } from "../../lib/data/donations";

async function who() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? "") };
}

/** BIL-06: void an unpaid invoice, with a reason. Cancels the application it belongs to (MEM-11). Audited. */
export async function voidInvoiceAction(number: string, formData: FormData) {
  const admin = await requireAdmin(`/admin/invoices/${number}`, "invoices.void");
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) redirect(`/admin/invoices/${number}?error=reason`);
  const inv = voidInvoice(number, reason);
  if (inv) record({ userId: admin.id, who: admin.name, action: "invoice_voided", ...(await who()), detail: `${number}: ${reason}` });
  revalidatePath("/", "layout");
  redirect(`/admin/invoices/${number}?done=voided`);
}

/** MEM-03 / FIN-08: the Treasurer records cash or a bank deposit against an invoice. Paid in full only (Q15). Audited. */
export async function recordPaymentAction(number: string, formData: FormData) {
  const admin = await requireAdmin(`/admin/invoices/${number}`, "payments.record");
  const channel: Channel = formData.get("channel") === "Bank" ? "Bank" : "Cash";
  const inv = settleInvoice(number, channel, admin.id);
  if (inv) record({ userId: admin.id, who: admin.name, action: "payment_recorded", ...(await who()), detail: `${number}: ${channel}, MWK ${inv.amount}` });
  revalidatePath("/", "layout");
  redirect(`/admin/invoices/${number}?done=recorded`);
}

/** A paid event place reserved from the portal is confirmed when the Treasurer records the money (EVT-04). */
export async function recordTicketPaymentAction(bookingId: string, formData: FormData) {
  const admin = await requireAdmin("/admin/events", "payments.record");
  const b = db.bookings.find((x) => x.id === bookingId);
  if (!b || b.status !== "awaiting_payment") redirect(`/admin/events/${b?.eventId ?? ""}`);
  const channel: Channel = formData.get("channel") === "Bank" ? "Bank" : "Cash";
  const u = userById(b.userId)!;
  const ev = db.events.find((e) => e.id === b.eventId)!;
  b.status = "confirmed"; b.ticketRef = nextTicketRef();
  db.payments.unshift({ ref: `${channel === "Cash" ? "CASH" : "BNK"}-${String(++db.seq.pay).padStart(6, "0")}`, userId: u.id, payer: u.name, source: ev.title, sourceKind: "event", eventId: ev.id, amount: b.price, fee: 0, channel, status: "successful", at: localStamp(), note: "Recorded by the Treasurer" });
  record({ userId: admin.id, who: admin.name, action: "ticket_payment_recorded", ...(await who()), detail: `${u.name}, ${ev.title}: ${channel}, MWK ${b.price}` });
  revalidatePath("/", "layout");
  redirect(`/admin/events/${ev.id}?tab=bookings&done=ticket-paid`);
}

/** A donor paid the Treasurer directly (cash, mobile money to the Treasurer's number, or a bank deposit). Audited. */
export async function recordDonationAction(ref: string, formData: FormData) {
  const admin = await requireAdmin("/admin/donations", "payments.record");
  const d = donationByRef(ref);
  if (!d) redirect("/admin/donations");
  const picked = String(formData.get("channel"));
  const channel: Channel = picked === "Airtel Money" || picked === "TNM Mpamba" || picked === "Bank" ? picked : "Cash";
  if (markDonationPaid(d, { channel, recordedBy: admin.name })) record({ userId: admin.id, who: admin.name, action: "donation_recorded", ...(await who()), detail: `${d.ref}, ${d.name}: ${channel}, MWK ${d.amount}` });
  revalidatePath("/", "layout");
  redirect("/admin/donations?done=recorded");
}

/** A pledge that was never paid. Paid donations can't be cancelled. Audited. */
export async function cancelDonationAction(ref: string) {
  const admin = await requireAdmin("/admin/donations", "payments.record");
  const d = donationByRef(ref);
  if (d && setDonationStatus(d, "cancelled", `Cancelled by ${admin.name}`)) record({ userId: admin.id, who: admin.name, action: "donation_cancelled", ...(await who()), detail: `${d.ref}, ${d.name}, MWK ${d.amount}` });
  revalidatePath("/", "layout");
  redirect("/admin/donations?done=cancelled");
}

/** Staff roles are given here (ACL-02). Member and Registered come from the membership itself, so they aren't edited.
 *  Only a super admin can give or take Super admin, and the last super admin can't be removed. Takes effect at once. */

export async function setRolesAction(userId: string, formData: FormData) {
  const admin = await requireAdmin(`/admin/members/${userId}`, "users.manage");
  const u = userById(userId);
  if (!u) redirect("/admin/members");
  const isSuper = admin.roles.includes("super_admin");
  const wanted = STAFF_ROLES.filter((r) => formData.getAll("roles").includes(r));
  const isStaff = (r: RoleId) => (STAFF_ROLES as readonly RoleId[]).includes(r);
  const next = new Set(u.roles.filter((r) => !isStaff(r)));
  for (const r of STAFF_ROLES) {
    const had = u.roles.includes(r);
    const keep = r === "super_admin" && !isSuper ? had : wanted.includes(r);
    if (keep) next.add(r);
  }
  if (u.roles.includes("super_admin") && !next.has("super_admin") && db.users.filter((x) => x.roles.includes("super_admin")).length === 1) {
    redirect(`/admin/members/${userId}?tab=roles&error=last-super`);
  }
  const before = u.roles.filter(isStaff);
  u.roles = [...next];
  const after = u.roles.filter(isStaff);
  record({ userId: admin.id, who: admin.name, action: "roles_changed", ...(await who()), detail: `${u.name}: ${before.map((r) => ROLE_LABEL[r]).join(", ") || "no staff role"} to ${after.map((r) => ROLE_LABEL[r]).join(", ") || "no staff role"}` });
  saveRecords();
  revalidatePath("/", "layout");
  redirect(`/admin/members/${userId}?tab=roles&done=roles`);
}
