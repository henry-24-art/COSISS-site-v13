import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "../data/db";

/** First run (no super admin yet): the person running the server creates the first admin account at /setup.
 *  To prove they run the server, they type a code printed in the server log (or SETUP_CODE, if set). When
 *  SESSION_PASSWORD is set, the code is worked out from it, so every server instance (on Vercel there can be several)
 *  expects the same code. Once a super admin exists, /setup is closed for good. */

const g = globalThis as unknown as { __cosissSetupCode?: string };

export const needsSetup = () => !db.users.some((u) => u.roles.includes("super_admin"));

/** Spaces, quotes and backticks copied along with a code (into Vercel's settings or the form) don't count. */
const clean = (code: string) => code.trim().replace(/^["'`]+|["'`]+$/g, "").trim().toUpperCase();
const fixedCode = () => clean(process.env.SETUP_CODE ?? "");

export function setupCode() {
  if (fixedCode()) return fixedCode();
  const secret = process.env.SESSION_PASSWORD;
  if (secret && secret.length >= 32) return createHmac("sha256", secret).update("cosiss-setup-code").digest("hex").slice(0, 10).toUpperCase();
  if (!g.__cosissSetupCode) g.__cosissSetupCode = randomBytes(5).toString("hex").toUpperCase();
  return g.__cosissSetupCode;
}

export function announceSetupCode() {
  if (!needsSetup()) return;
  if (fixedCode()) console.info(`[setup] No admin account yet. Open /setup and enter the code in the SETUP_CODE setting (${fixedCode().length} characters).`);
  else console.info(`[setup] No admin account yet. Open /setup and enter this code: ${setupCode()}`);
}

/** Account recovery is off unless ADMIN_RECOVERY_CODE (12+ characters) is set. Set it only while it's needed. */
const recoveryCode = () => clean(process.env.ADMIN_RECOVERY_CODE ?? "");
export const recoveryOn = () => recoveryCode().length >= 12;

export function recoveryCodeMatches(given: string) {
  if (!recoveryOn()) return false;
  const a = Buffer.from(clean(given));
  const b = Buffer.from(recoveryCode());
  return a.length === b.length && timingSafeEqual(a, b);
}

export function codeMatches(given: string) {
  const a = Buffer.from(clean(given));
  const b = Buffer.from(clean(setupCode()));
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (!ok) console.warn(`[setup] A code that doesn't match was entered at /setup. Expected: ${fixedCode() ? "the SETUP_CODE setting" : "the code printed in the line above"}.`);
  return ok;
}
