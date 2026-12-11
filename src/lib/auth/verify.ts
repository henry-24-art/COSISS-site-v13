import "server-only";
import { randomBytes, createHash } from "node:crypto";
import { userById } from "../data/db";
import { loadJson, registerSaver, scheduleSave } from "../data/persist";

/** Email verification links (AUTH-05). A random token is mailed; only its SHA-256 is kept, it works once and
 *  expires after 24 hours. Until an email provider is configured (TRD: SMTP via the worker), the link is written
 *  to the server log so the team can open it while testing. Pending links are saved with the other records, so
 *  they still work after a restart. */

type Pending = { userId: string; hash: string; expires: number };
const g = globalThis as unknown as { __cosissVerify?: Pending[] };
const pending = (g.__cosissVerify ??= (loadJson<Pending[]>("verify") ?? []).filter((p) => p.expires > Date.now()));
registerSaver(
  "verify",
  () => pending.filter((p) => p.expires > Date.now()),
  (v) => { pending.splice(0, pending.length, ...((v as Pending[]) ?? [])); }, // saved by another server instance
);
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export function issueVerification(userId: string, origin: string) {
  const token = randomBytes(24).toString("base64url");
  for (let i = pending.length - 1; i >= 0; i--) if (pending[i].userId === userId) pending.splice(i, 1);
  pending.push({ userId, hash: sha(token), expires: Date.now() + 24 * 3600_000 });
  scheduleSave();
  const url = `${origin}/verify-email?token=${token}`;
  const u = userById(userId);
  console.info(`[email] Verification link for ${u?.email ?? userId}: ${url}`);
  return url;
}

export function consumeVerification(token: string) {
  const i = pending.findIndex((p) => p.hash === sha(token));
  if (i < 0) return null;
  const [p] = pending.splice(i, 1);
  scheduleSave();
  if (p.expires < Date.now()) return null;
  const u = userById(p.userId);
  if (!u) return null;
  u.emailVerified = true;
  return u;
}
