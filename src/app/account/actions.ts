"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "../../lib/auth/dal";
import { profileSchema } from "../../lib/auth/schemas";
import { describeDevice, record } from "../../lib/auth/store";
import { applyForMembership, bookEvent, db, profileGaps, userById } from "../../lib/demo/db";
import { issueVerification } from "../../lib/auth/verify";
import { siteOrigin } from "../../lib/site-origin";

/** Member portal actions. Every one checks who is signed in on the server and only touches that person's records.
 *  Online payment (PayChangu, PAY-01 to PAY-03) is not connected yet, so there is no pay action here: invoices show how
 *  to pay the Treasurer, who records the payment from the admin console. */

async function who() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? "") };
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

export async function resendVerification() {
  const user = await requireUser("/account");
  const u = userById(user.id)!;
  if (u.emailVerified) redirect("/account");
  issueVerification(u.id, await siteOrigin());
  record({ userId: user.id, who: user.name, action: "email_verification_sent", ...(await who()) });
  redirect("/account?done=link-sent");
}

export async function bookEventAction(eventId: string) {
  const user = await requireUser("/account/events");
  const u = userById(user.id)!;
  if (!u.emailVerified) redirect("/account/events?error=verify-email");
  const r = bookEvent(user.id, eventId);
  if (!r.ok) redirect(`/account/events?error=${"locked" in r && r.locked ? "locked" : "closed"}&event=${eventId}`);
  record({ userId: user.id, who: user.name, action: "event_booked", ...(await who()), detail: db.events.find((e) => e.id === eventId)?.title });
  revalidatePath("/", "layout");
  redirect(`/account/tickets?done=${r.booking.status === "applied" ? "applied" : r.booking.status === "awaiting_payment" ? "reserved" : "booked"}`);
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
