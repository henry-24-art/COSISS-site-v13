"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "../../lib/auth/dal";
import { profileSchema } from "../../lib/auth/schemas";
import { describeDevice, record } from "../../lib/auth/store";
import { applyForMembership, bookEvent, db, invoicesFor, profileGaps, settleInvoice, userById, type Channel } from "../../lib/demo/db";

/** Member portal actions. Every one checks who is signed in on the server and only touches that person's records.
 *  Payments here are DEMO payments: they stand in for PayChangu's hosted checkout plus server-side verification
 *  (PAY-01 to PAY-03), so the access guard and receipts can be tried end to end. */

async function who() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? "") };
}

const CHANNELS: Channel[] = ["Airtel Money", "TNM Mpamba", "Card"];

export async function payInvoice(number: string, formData: FormData) {
  const user = await requireUser("/account/invoices");
  const inv = invoicesFor(user.id).find((i) => i.number === number);
  if (!inv) redirect("/account/invoices?error=not-found");
  const u = userById(user.id)!;
  if (!u.emailVerified) redirect("/account/invoices?error=verify-email"); // AUTH-05
  const channel = (CHANNELS.find((c) => c === formData.get("channel")) ?? "Airtel Money") as Channel;
  const done = settleInvoice(number, channel, user.id);
  if (done) record({ userId: user.id, who: user.name, action: "payment", ...(await who()), detail: `${inv.number} via ${channel} (demo)` });
  revalidatePath("/", "layout");
  redirect(`/account/invoices?done=paid&invoice=${encodeURIComponent(number)}`);
}

export async function applyMembership() {
  const user = await requireUser("/account");
  const u = userById(user.id)!;
  if (profileGaps(u).length) redirect("/account/profile?from=apply"); // AUTH-04: profile first
  if (!u.emailVerified) redirect("/account?error=verify-email");
  const inv = applyForMembership(user.id);
  record({ userId: user.id, who: user.name, action: "membership_applied", ...(await who()), detail: inv.number });
  revalidatePath("/", "layout");
  redirect("/account/invoices?done=applied");
}

export async function verifyEmail() {
  const user = await requireUser("/account");
  const u = userById(user.id)!;
  u.emailVerified = true;
  record({ userId: user.id, who: user.name, action: "email_verified", ...(await who()), detail: "Demo: link opened" });
  revalidatePath("/", "layout");
  redirect("/account?done=verified");
}

export async function bookEventAction(eventId: string) {
  const user = await requireUser("/account/events");
  const u = userById(user.id)!;
  if (!u.emailVerified) redirect("/account/events?error=verify-email");
  const r = bookEvent(user.id, eventId);
  if (!r.ok) redirect(`/account/events?error=${"locked" in r && r.locked ? "locked" : "closed"}&event=${eventId}`);
  record({ userId: user.id, who: user.name, action: "event_booked", ...(await who()), detail: db.events.find((e) => e.id === eventId)?.title });
  revalidatePath("/", "layout");
  redirect(r.booking.status === "applied" ? `/account/tickets?done=applied` : `/account/tickets?done=booked`);
}

export type ProfileResult = { status: "ok" } | { status: "error"; message: string; field?: string };

export async function saveProfile(values: unknown): Promise<ProfileResult> {
  const user = await requireUser("/account/profile");
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) { const i = parsed.error.issues[0]; return { status: "error", message: i.message, field: String(i.path[0]) }; }
  const v = parsed.data;
  if (v.studentStatus === "student" && !v.yearOfStudy) return { status: "error", field: "yearOfStudy", message: "Choose your year of study." };
  const u = userById(user.id)!;
  Object.assign(u, {
    name: v.name, phone: v.phone, programme: v.programme, department: v.department, studentStatus: v.studentStatus,
    yearOfStudy: v.studentStatus === "student" ? Number(v.yearOfStudy) : null, academicYear: v.academicYear,
  });
  record({ userId: user.id, who: u.name, action: "profile_updated", ...(await who()) });
  revalidatePath("/", "layout");
  return { status: "ok" };
}
