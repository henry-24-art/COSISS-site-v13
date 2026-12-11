import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "../data/db";

/** First run (no super admin yet): the person running the server creates the first admin account at /setup.
 *  To prove they run the server, they type a one-time code printed in the server log (or set SETUP_CODE).
 *  Once a super admin exists, /setup is closed for good. */

const g = globalThis as unknown as { __cosissSetupCode?: string };

export const needsSetup = () => !db.users.some((u) => u.roles.includes("super_admin"));

export function setupCode() {
  if (process.env.SETUP_CODE) return process.env.SETUP_CODE;
  if (!g.__cosissSetupCode) g.__cosissSetupCode = randomBytes(5).toString("hex").toUpperCase();
  return g.__cosissSetupCode;
}

export function announceSetupCode() {
  if (!needsSetup() || process.env.SETUP_CODE) return;
  console.info(`[setup] No admin account yet. Open /setup and enter this code: ${setupCode()}`);
}

export function codeMatches(given: string) {
  const a = Buffer.from(given.trim().toUpperCase());
  const b = Buffer.from(setupCode().toUpperCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
