import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { sealData, unsealData } from "iron-session";

/** Encrypted cookie session (iron-session, as in TRD section 11). The cookie only holds who you are and a version number;
 *  everything else is looked up on the server. Bumping the version signs a person out everywhere (AUTH-08). */

export const SESSION_COOKIE = "cosiss_session";
const TTL_SECONDS = 60 * 60 * 24 * 7;

function password(): string {
  const p = process.env.SESSION_PASSWORD;
  if (p && p.length >= 32) return p;
  if (process.env.NODE_ENV === "production") throw new Error("Set SESSION_PASSWORD (at least 32 characters) before running in production.");
  return "dev-only-cosiss-session-password-change-me-0123456789";
}

export type SessionData = { userId: string; v: number };

export async function createSession(userId: string, version: number) {
  const seal = await sealData({ userId, v: version }, { password: password(), ttl: TTL_SECONDS });
  (await cookies()).set(SESSION_COOKIE, seal, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL_SECONDS,
  });
}

export async function readSession(): Promise<SessionData | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  await io(); // unsealing checks the clock: tell Cache Components this is request-time work
  try {
    const data = await unsealData<Partial<SessionData>>(value, { password: password(), ttl: TTL_SECONDS });
    return data.userId && typeof data.v === "number" ? { userId: data.userId, v: data.v } : null;
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}
