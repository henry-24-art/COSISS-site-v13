import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "../data/db";

/** First run (no super admin yet): the person running the server creates the first admin account at /setup.
 *  To prove they run the server, they type a code printed in the server log (or SETUP_CODE, if set). When
 *  SESSION_PASSWORD is set, the code is worked out from it, so every server instance (on Vercel there can be several)
 *  expects the same code. Once a super admin exists, /setup is closed for good. */

const g = globalThis as unknown as { __cosissSetupCode?: string };

export const needsSetup = () => !db.users.some((u) => u.roles.includes("super_admin"));

export function setupCode() {
  if (process.env.SETUP_CODE) return process.env.SETUP_CODE;
  const secret = process.env.SESSION_PASSWORD;
  if (secret && secret.length >= 32) return createHmac("sha256", secret).update("cosiss-setup-code").digest("hex").slice(0, 10).toUpperCase();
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
