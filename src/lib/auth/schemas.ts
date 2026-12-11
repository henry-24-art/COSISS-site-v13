import { z } from "zod";

/** Sign-in form (AUTH-03). The field is labelled "Username" on screen, but it still accepts a registration number
 *  or an email too, so nobody who signed up with one of those is locked out.
 *  No password-strength rule here on purpose: strength is checked at sign-up, not at sign-in. */
export const signInSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});
export type SignInValues = z.infer<typeof signInSchema>;

/** Registration numbers look like PROGRAMME/YY/[MODE/]NNN, for example BIS/25/ODL/060 (PRD AUTH-01, TRD section 6.3). */
export const REGISTRATION = /^[A-Z]{2,6}\/\d{2}\/(?:[A-Z]{2,4}\/)?\d{3}$/;

export type Identifier = { kind: "email" | "registration" | "username"; value: string };

/** AUTH-02: registration numbers are stored upper-case, trimmed, with single "/" separators. */
export function normaliseRegNo(raw: string) {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function normaliseIdentifier(raw: string): Identifier {
  const text = raw.trim();
  if (text.includes("@")) return { kind: "email", value: text.toLowerCase() };
  const reg = text.toUpperCase().replace(/[\s\\/-]+/g, "/");
  if (REGISTRATION.test(reg)) return { kind: "registration", value: reg };
  return { kind: "username", value: text.toLowerCase() };
}

/** Sign-up (AUTH-01, AUTH-02, PDATA-01): registration number OR username, plus name, email, password and consent. */
export const signUpSchema = z
  .object({
    hasRegNo: z.enum(["yes", "no"]),
    regNo: z.string().optional(),
    username: z.string().optional(),
    name: z.string().trim().min(3, "Enter your full name."),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password: z.string().min(10, "Use at least 10 characters.").regex(/[A-Za-z]/, "Include at least one letter.").regex(/[0-9]/, "Include at least one number."),
    consent: z.boolean().refine((v) => v, "Please accept the privacy notice to continue."),
  })
  .superRefine((v, ctx) => {
    if (v.hasRegNo === "yes") {
      const reg = normaliseRegNo(v.regNo ?? "");
      if (!reg) ctx.addIssue({ code: "custom", path: ["regNo"], message: "Enter your registration number." });
      else if (!REGISTRATION.test(reg)) ctx.addIssue({ code: "custom", path: ["regNo"], message: "Registration number format is not valid. Example: BIS/25/ODL/060" });
    } else {
      const u = (v.username ?? "").trim();
      if (u.length < 3) ctx.addIssue({ code: "custom", path: ["username"], message: "Choose a username of at least 3 characters." });
      else if (!/^[a-zA-Z0-9._]+$/.test(u)) ctx.addIssue({ code: "custom", path: ["username"], message: "Use letters, numbers, dots or underscores only." });
    }
  });
export type SignUpValues = z.infer<typeof signUpSchema>;

export const resetSchema = z.object({ identifier: z.string().trim().min(3, "Enter your username or email.") });
export type ResetValues = z.infer<typeof resetSchema>;

/** Profile completion and edits (AUTH-04, AUTH-09). Malawi numbers: +265 then 9 digits starting 8 or 9 (or 1 for landlines). */
export const profileSchema = z.object({
  name: z.string().trim().min(3, "Enter your full name."),
  phone: z.string().trim().refine((v) => /^(\+?265|0)\s?[189](\s?\d){8}$/.test(v.replace(/[-\s]/g, " ").trim()), "Enter a Malawian phone number, for example +265 999 123 456."),
  programme: z.string().trim().min(2, "Choose your programme."),
  department: z.string().trim().min(2, "Enter your department."),
  studentStatus: z.enum(["student", "non_student"]),
  yearOfStudy: z.string().optional(),
  academicYear: z.string().min(4, "Choose the academic year."),
});
export type ProfileValues = z.infer<typeof profileSchema>;
