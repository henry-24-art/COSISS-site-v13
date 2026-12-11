import { z } from "zod";

/** What the Donate page asks for, shared by the form and POST /api/donations so both check the same rules. */

export const DONATION_MIN = 500;
export const DONATION_MAX = 5_000_000;
export const DONATION_PRESETS = [2000, 5000, 10000, 20000] as const;
/** Until online payment is switched on, donors pay the Treasurer directly. */
export const MANUAL_INSTRUCTIONS = "Pay the COSISS Treasurer in cash or by mobile money and quote your reference. The Treasurer confirms it and the status changes to paid.";
export const DONOR_TYPE_LABEL = { student: "Student", non_student: "Not a student" } as const;

/** Malawi numbers may be typed as 0991 234 567 or +265 991 234 567; other countries need their + code. */
export function normalisePhone(raw: string) {
  const s = raw.replace(/[\s().-]/g, "");
  if (/^0[1-9]\d{8}$/.test(s)) return `+265${s.slice(1)}`;
  if (/^265[1-9]\d{8}$/.test(s)) return `+${s}`;
  if (/^\+[1-9]\d{7,14}$/.test(s)) return s;
  return null;
}

/** +265991234567 as "+265 991 234 567"; other numbers as stored. */
export function formatPhone(p: string) {
  const m = p.match(/^\+265(\d{3})(\d{3})(\d{3})$/);
  return m ? `+265 ${m[1]} ${m[2]} ${m[3]}` : p;
}

export const donationSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80, "Use 80 characters or fewer."),
  phone: z.string().trim().min(1, "Enter your phone number.").refine((v) => normalisePhone(v) !== null, "Enter a phone number like 0991 234 567 or +265 991 234 567."),
  donorType: z.enum(["student", "non_student"], { error: "Choose student or not a student." }),
  occupation: z.string().trim().max(80, "Use 80 characters or fewer.").optional(),
  amount: z.coerce.number({ error: "Enter an amount." }).int("Use whole kwacha.")
    .min(DONATION_MIN, `The smallest donation is MWK ${DONATION_MIN.toLocaleString("en-GB")}.`)
    .max(DONATION_MAX, `For more than MWK ${DONATION_MAX.toLocaleString("en-GB")}, please contact the Treasurer.`),
});

export type DonationInput = z.input<typeof donationSchema>;
export type DonationValues = z.output<typeof donationSchema>;
