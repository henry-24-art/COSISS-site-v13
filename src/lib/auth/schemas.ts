import { z } from "zod";

/** Sign-in form (AUTH-03): registration number OR username OR email, plus password.
 *  No password-strength rule here on purpose: strength is checked at sign-up, not at sign-in. */
export const signInSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your registration number, username or email."),
  password: z.string().min(1, "Enter your password."),
});
export type SignInValues = z.infer<typeof signInSchema>;

/** Registration numbers look like PROGRAMME/YY/[MODE/]NNN, for example BIS/25/ODL/060 (PRD AUTH-01, TRD section 6.3). */
const REGISTRATION = /^[A-Z]{2,6}\/\d{2}\/(?:[A-Z]{2,4}\/)?\d{3}$/;

export type Identifier = { kind: "email" | "registration" | "username"; value: string };

/** AUTH-02: registration numbers are stored upper-case, trimmed, with single "/" separators. */
export function normaliseIdentifier(raw: string): Identifier {
  const text = raw.trim();
  if (text.includes("@")) return { kind: "email", value: text.toLowerCase() };
  const reg = text.toUpperCase().replace(/[\s\\/-]+/g, "/");
  if (REGISTRATION.test(reg)) return { kind: "registration", value: reg };
  return { kind: "username", value: text.toLowerCase() };
}
