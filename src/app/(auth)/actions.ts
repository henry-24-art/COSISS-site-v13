"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signInSchema, signUpSchema, resetSchema, setupSchema, recoverSchema, normaliseIdentifier, normaliseRegNo, type RecoverValues, type SetupValues } from "../../lib/auth/schemas";
import { db, createUser } from "../../lib/data/db";
import { banActive, findUser, getCurrentUser, verifyPassword } from "../../lib/auth/dal";
import { createSession, destroySession } from "../../lib/auth/session";
import { issueVerification } from "../../lib/auth/verify";
import { codeMatches, needsSetup, recoveryCodeMatches, recoveryOn } from "../../lib/auth/setup";
import { hashPassword } from "../../lib/auth/user";
import { saveRecords } from "../../lib/data/db";
import { syncFromRemote } from "../../lib/data/persist";
import { siteOrigin } from "../../lib/site-origin";
import { bumpSessionVersion, checkLimit, clearFailures, describeDevice, noteFailure, record, sessionVersion } from "../../lib/auth/store";
import { permissionsFor } from "../../lib/auth/permissions";

export type SignInResult =
  | { status: "ok"; to: string; scene: "account" | "admin" }
  | { status: "error"; message: string; field?: "identifier" | "password" };

/** Only send people to pages inside the site's signed-in areas (stops open redirects). */
function safeNext(next: string | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return /^\/(account|admin|home)(\/|\?|#|$)/.test(next) ? next : null;
}

async function requestInfo() {
  await syncFromRemote(); // every action here reads accounts, so pick up any another server instance saved
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "127.0.0.1",
    device: describeDevice(h.get("user-agent") ?? ""),
  };
}

export async function signIn(values: unknown, next?: string): Promise<SignInResult> {
  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { status: "error", message: issue.message, field: issue.path[0] === "password" ? "password" : "identifier" };
  }
  const { ip, device } = await requestInfo();
  const id = normaliseIdentifier(parsed.data.identifier);
  const keys = [`acct:${id.value}`, `ip:${ip}`];

  const limit = checkLimit(keys); // AUTH-07
  if (limit.blocked) {
    record({ userId: null, who: id.value, action: "sign_in_blocked", ip, device, detail: "Rate limit reached" });
    return { status: "error", message: `Too many sign-in attempts. Please wait ${limit.retryMinutes} minute${limit.retryMinutes === 1 ? "" : "s"} and try again.` };
  }

  const user = findUser(id);
  const valid = verifyPassword(user, parsed.data.password);
  if (!user || !valid) {
    noteFailure(keys);
    record({ userId: user?.id ?? null, who: user?.name ?? id.value, action: "sign_in_failed", ip, device, detail: user ? "Wrong password" : "Unknown account" });
    // The same message for "no such account" and "wrong password", so the form never reveals which accounts exist.
    return { status: "error", message: "We couldn't sign you in with those details. Check them and try again." };
  }

  if (banActive(user)) { // AUD-05: refuse, with a message
    record({ userId: user.id, who: user.name, action: "sign_in_banned", ip, device, detail: user.ban?.reason });
    const until = user.ban?.until ? ` until ${new Date(user.ban.until).toLocaleDateString("en-GB", { dateStyle: "long" })}` : "";
    return { status: "error", message: `This account is suspended${until}. Reason: ${user.ban?.reason} If you think this is a mistake, contact the society executive.` };
  }

  clearFailures(keys[0]);
  await createSession(user.id, sessionVersion(user.id));
  record({ userId: user.id, who: user.name, action: "sign_in", ip, device });

  const isAdmin = permissionsFor(user.roles).includes("admin.access");
  const to = safeNext(next) ?? (isAdmin ? "/admin" : "/account");
  return { status: "ok", to, scene: to.startsWith("/admin") ? "admin" : "account" };
}

/** AUTH-08: sign out on this device. */
export async function signOut(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    const { ip, device } = await requestInfo();
    record({ userId: user.id, who: user.name, action: "sign_out", ip, device });
  }
  await destroySession();
  redirect("/home");
}

/** AUTH-08: sign out on every device (every older session cookie stops working). */
export async function signOutEverywhere(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    const { ip, device } = await requestInfo();
    bumpSessionVersion(user.id);
    record({ userId: user.id, who: user.name, action: "sign_out_all", ip, device });
  }
  await destroySession();
  redirect("/sign-in?signedout=all");
}

export type SignUpResult =
  | { status: "ok"; to: string }
  | { status: "error"; message: string; field?: "regNo" | "username" | "email" | "password" | "name" | "confirm" | "relation" };

/** AUTH-01/02: create an account with a registration number or a username, then sign straight in.
 *  The new person lands on their dashboard, which asks them to verify their email and complete their profile (POR-02). */
export async function signUp(values: unknown): Promise<SignUpResult> {
  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const f = issue.path[0];
    return { status: "error", message: issue.message, field: f === "regNo" || f === "username" || f === "email" || f === "password" || f === "name" || f === "confirm" || f === "relation" ? f : undefined };
  }
  const { ip, device } = await requestInfo();
  const limit = checkLimit([`signup:${ip}`]);
  if (limit.blocked) return { status: "error", message: `Too many attempts. Please wait ${limit.retryMinutes} minutes and try again.` };

  const v = parsed.data;
  const regNo = v.kind === "student" ? normaliseRegNo(v.regNo ?? "") : undefined;
  const username = v.kind === "student" ? regNo!.toLowerCase().replace(/\//g, ".") : (v.username ?? "").trim().toLowerCase();
  if (regNo && db.users.some((u) => u.regNo === regNo)) return { status: "error", field: "regNo", message: "This registration number is already registered. Try signing in instead." };
  if (v.kind === "associate" && db.users.some((u) => u.username.toLowerCase() === username)) return { status: "error", field: "username", message: "This username is taken." };
  if (db.users.some((u) => u.email.toLowerCase() === v.email)) return { status: "error", field: "email", message: "An account already uses this email. Try signing in, or reset your password." };
  // AUD-05: banned people can't come back with the same email or registration number.
  if (db.users.some((u) => u.ban && (u.email.toLowerCase() === v.email || (regNo && u.regNo === regNo)))) {
    noteFailure([`signup:${ip}`]);
    return { status: "error", message: "We can't create an account with these details. Contact the society executive." };
  }

  const user = createUser({ name: v.name, regNo, username, email: v.email, password: v.password, associate: v.kind === "associate" });
  record({ userId: user.id, who: user.name, action: "sign_up", ip, device, detail: regNo ? `Student, ${regNo}` : `Non-student (${v.relation}), username ${username}` });
  issueVerification(user.id, await siteOrigin());
  await createSession(user.id, sessionVersion(user.id));
  record({ userId: user.id, who: user.name, action: "sign_in", ip, device });
  return { status: "ok", to: "/account" };
}

/** AUTH-06: always the same answer, whether or not the account exists (no account discovery). */
export async function requestPasswordReset(values: unknown): Promise<{ status: "ok" } | { status: "error"; message: string }> {
  const parsed = resetSchema.safeParse(values);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { ip, device } = await requestInfo();
  const limit = checkLimit([`reset:${ip}`]);
  if (!limit.blocked) {
    noteFailure([`reset:${ip}`]); // counts towards the same 5 per 15 minutes
    const user = findUser(normaliseIdentifier(parsed.data.identifier));
    record({ userId: user?.id ?? null, who: user?.name ?? parsed.data.identifier, action: "password_reset_requested", ip, device, detail: user ? "Reset email requested" : "No such account" });
  }
  return { status: "ok" };
}

export type SetupResult = { status: "ok"; to: string } | { status: "error"; message: string; field?: keyof SetupValues };

/** Creates the first super admin (see lib/auth/setup.ts). Refused once one exists. */
export async function createFirstAdmin(values: SetupValues): Promise<SetupResult> {
  const { ip, device } = await requestInfo();
  if (!needsSetup()) return { status: "error", message: "Setup is already done. Sign in instead." };
  const limit = checkLimit([`setup:${ip}`]);
  if (limit.blocked) return { status: "error", message: `Too many attempts. Please wait ${limit.retryMinutes} minutes and try again.` };
  const parsed = setupSchema.safeParse(values);
  if (!parsed.success) { const i = parsed.error.issues[0]; return { status: "error", message: i.message, field: i.path[0] as keyof SetupValues }; }
  const v = parsed.data;
  if (!codeMatches(v.code)) { noteFailure([`setup:${ip}`]); return { status: "error", field: "code", message: "That code doesn't match the one in the server log." }; }
  const user = createUser({ name: v.name, username: v.username.toLowerCase(), email: v.email, password: v.password, roles: ["super_admin"], emailVerified: true, associate: true });
  record({ userId: user.id, who: user.name, action: "sign_up", ip, device, detail: "First super admin, created at /setup" });
  await createSession(user.id, sessionVersion(user.id));
  record({ userId: user.id, who: user.name, action: "sign_in", ip, device });
  return { status: "ok", to: "/admin" };
}

export type RecoverResult = { status: "ok"; to: string; username: string } | { status: "error"; message: string; field?: keyof RecoverValues };

/** Sets a new password on a super admin account with ADMIN_RECOVERY_CODE (see lib/auth/setup.ts), signs out their
 *  other sessions and signs them in. With the username left empty it works only when there is one super admin. */
export async function recoverAdmin(values: RecoverValues): Promise<RecoverResult> {
  const { ip, device } = await requestInfo();
  if (!recoveryOn()) return { status: "error", message: "Account recovery is switched off on this site." };
  const limit = checkLimit([`recover:${ip}`]);
  if (limit.blocked) return { status: "error", message: `Too many attempts. Please wait ${limit.retryMinutes} minutes and try again.` };
  const parsed = recoverSchema.safeParse(values);
  if (!parsed.success) { const i = parsed.error.issues[0]; return { status: "error", message: i.message, field: i.path[0] as keyof RecoverValues }; }
  const v = parsed.data;
  if (!recoveryCodeMatches(v.code)) {
    noteFailure([`recover:${ip}`]);
    record({ userId: null, who: "Unknown", action: "sign_in_failed", ip, device, detail: "Wrong admin recovery code" });
    return { status: "error", field: "code", message: "That recovery code doesn't match the ADMIN_RECOVERY_CODE setting." };
  }
  const admins = db.users.filter((u) => u.roles.includes("super_admin"));
  let user = admins[0];
  if (v.identifier) {
    const found = findUser(normaliseIdentifier(v.identifier));
    if (!found || !found.roles.includes("super_admin")) return { status: "error", field: "identifier", message: "No super admin has that username or email. Leave it empty to reset the only super admin." };
    user = found;
  } else if (admins.length !== 1) {
    return { status: "error", field: "identifier", message: admins.length ? "There is more than one super admin. Enter the username or email of the one to reset." : "There's no admin account yet. Use /setup instead." };
  }
  Object.assign(user, hashPassword(v.password));
  saveRecords();
  bumpSessionVersion(user.id); // signs the account out everywhere else
  for (const k of [user.username, user.email.toLowerCase()]) if (k) clearFailures(`acct:${k}`);
  record({ userId: user.id, who: user.name, action: "password_recovered", ip, device, detail: "New password set at /recover" });
  await createSession(user.id, sessionVersion(user.id));
  record({ userId: user.id, who: user.name, action: "sign_in", ip, device });
  return { status: "ok", to: "/admin", username: user.username || user.email };
}
