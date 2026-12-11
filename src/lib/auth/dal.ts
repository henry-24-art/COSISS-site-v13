import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { timingSafeEqual, scryptSync } from "node:crypto";
import { permissionsFor, type Permission } from "./permissions";
import type { UserRecord } from "./user";
import { db } from "../data/db";
import { syncFromRemote } from "../data/persist";
import { readSession } from "./session";
import { sessionVersion } from "./store";
import type { Identifier } from "./schemas";

/** DATA ACCESS LAYER: the one place that answers "who is signed in" and "may they do this".
 *  Pages and layouts call requireUser()/requireAdmin(); nothing else reads the session cookie. */

export type CurrentUser = Omit<UserRecord, "salt" | "passwordHash"> & { permissions: Permission[] };

export function banActive(u: UserRecord): boolean {
  return !!u.ban && (u.ban.until === null || new Date(u.ban.until).getTime() > Date.now());
}

function toCurrent(u: UserRecord): CurrentUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { salt, passwordHash, ...safe } = u;
  return { ...safe, permissions: permissionsFor(u.roles) };
}

export function findUser(id: Identifier): UserRecord | undefined {
  // Only accounts with a password can sign in (the generated register rows have none).
  return db.users.filter((u) => u.passwordHash).find((u) =>
    id.kind === "email" ? u.email.toLowerCase() === id.value
    : id.kind === "registration" ? u.regNo === id.value
    : u.username.toLowerCase() === id.value,
  );
}

const DUMMY = { salt: "0".repeat(32), passwordHash: scryptSync("unused", "0".repeat(32), 32).toString("hex") };

/** Always does one hash, even for unknown accounts, so response time doesn't reveal which accounts exist. */
export function verifyPassword(user: UserRecord | undefined, password: string): boolean {
  const target = user?.passwordHash ? user : DUMMY;
  const given = scryptSync(password, target.salt, 32);
  const ok = timingSafeEqual(given, Buffer.from(target.passwordHash, "hex"));
  return !!user?.passwordHash && ok;
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session) return null;
  await syncFromRemote(); // with Redis: take any records another server instance saved since
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || banActive(user) || sessionVersion(user.id) !== session.v) return null;
  return toCurrent(user);
});

export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/** Console access needs admin.access; a page can ask for a more specific permission too. The server checks, not just the sidebar (ACL-06). */
export async function requireAdmin(next: string, permission?: Permission): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (!user.permissions.includes("admin.access")) redirect("/account");
  if (permission && !user.permissions.includes(permission)) redirect("/admin");
  return user;
}
