import "server-only";
import { localStamp } from "../format";
import { db, saveRecords, type Channel, type Donation, type DonationStatus } from "./db";
import { normalisePhone, type DonationValues } from "../donations/schema";
import type { Verification } from "../payments/provider";

/** Donations from anyone (no account needed). Saved with the other records; a paid donation also becomes a
 *  payment, so it shows in the Treasurer dashboard, its charts and the payments CSV under "Donations". */

const pad = (n: number, w: number) => String(n).padStart(w, "0");
export const donationByRef = (ref: string) => db.donations.find((d) => d.ref === ref);

export function createDonation(v: DonationValues, provider: Donation["provider"]): Donation {
  const d: Donation = {
    ref: `DON-${localStamp().slice(0, 4)}-${pad(++db.seq.donation, 5)}`,
    name: v.name.trim(), phone: normalisePhone(v.phone)!, donorType: v.donorType,
    occupation: v.donorType === "non_student" && v.occupation?.trim() ? v.occupation.trim() : undefined,
    amount: v.amount, currency: "MWK", status: "pending", provider, createdAt: localStamp(),
  };
  db.donations.unshift(d);
  saveRecords();
  return d;
}

/** Marks a donation paid once (later calls do nothing) and records the matching payment. */
export function markDonationPaid(d: Donation, how: { channel: Channel; providerRef?: string; fee?: number; recordedBy?: string }) {
  if (d.status === "paid") return false;
  const prefix = how.channel === "Cash" ? "CASH" : how.channel === "Bank" ? "BNK" : how.recordedBy ? "MM" : "PCH";
  const paymentRef = `${prefix}-${pad(++db.seq.pay, 6)}`;
  d.status = "paid"; d.paidAt = localStamp(); d.channel = how.channel; d.providerRef = how.providerRef ?? d.providerRef; d.paymentRef = paymentRef;
  db.payments.unshift({
    ref: paymentRef, userId: null, payer: d.name, source: `Donation ${d.ref}`, sourceKind: "donation", amount: d.amount, fee: how.fee ?? 0,
    channel: how.channel, status: "successful", at: d.paidAt, note: how.recordedBy ? `Recorded by ${how.recordedBy}` : "Verified with PayChangu",
  });
  saveRecords();
  return true;
}

export function setDonationStatus(d: Donation, status: Exclude<DonationStatus, "paid">, note?: string) {
  if (d.status === "paid") return false;
  d.status = status; if (note) d.note = note;
  saveRecords();
  return true;
}

/** Applies what the provider said, after checking it is about this donation, in kwacha, for the full amount. */
export function applyVerification(d: Donation, v: Verification): "paid" | "pending" | "failed" | "mismatch" {
  if (v.state === "paid") {
    if (v.txRef !== d.ref || v.currency.toUpperCase() !== d.currency || v.amount < d.amount) {
      d.note = `Provider reported ${v.currency} ${v.amount} for ${v.txRef || "an unknown reference"}; check before accepting.`;
      saveRecords();
      return "mismatch";
    }
    markDonationPaid(d, { channel: v.channel ?? "Online", providerRef: v.providerRef });
    return "paid";
  }
  if (v.state === "failed" && d.status === "pending") setDonationStatus(d, "failed", "Payment failed or was cancelled at checkout.");
  return v.state;
}

/** The public view of a donation: no name or phone number. */
export function publicDonation(d: Donation) {
  return { ref: d.ref, status: d.status, amount: d.amount, currency: d.currency, createdAt: d.createdAt, paidAt: d.paidAt ?? null, provider: d.provider };
}

export function donationTotals(list = db.donations) {
  const paid = list.filter((d) => d.status === "paid");
  return {
    received: paid.reduce((s, d) => s + d.amount, 0), paidCount: paid.length,
    pending: list.filter((d) => d.status === "pending").length,
    students: paid.filter((d) => d.donorType === "student").length,
  };
}

export type DonationFilter = { q: string; status: string; type: string };
export function filterDonations(f: DonationFilter) {
  const q = f.q.trim().toLowerCase();
  return db.donations.filter((d) => (!f.status || d.status === f.status) && (!f.type || d.donorType === f.type)
    && (!q || d.ref.toLowerCase().includes(q) || d.name.toLowerCase().includes(q) || d.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "\u0000")));
}
