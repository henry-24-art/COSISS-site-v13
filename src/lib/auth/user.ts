import "server-only";
import { randomBytes, scryptSync } from "node:crypto";
import type { RoleId } from "./permissions";

/** The shape of an account and of an event, until the Go API owns them. */

export type MembershipState = "active" | "renewal_due" | "grace" | "lapsed" | "pending" | "alumni" | "none";

export type UserRecord = {
  id: string;
  name: string;
  regNo?: string;
  username: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  programme: string;
  department: string;
  yearOfStudy: number | null;
  academicYear?: string;
  studentStatus?: "student" | "non_student";
  graduationYear?: number | null;
  roles: RoleId[];
  membership: { state: MembershipState; number?: string; validUntil?: string; since?: number };
  ban?: { reason: string; until: string | null };
  createdAt: string;
  salt: string;
  passwordHash: string;
};

/** scrypt with a random salt per password. */
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, passwordHash: scryptSync(password, salt, 32).toString("hex") };
}

/** Programmes offered at MUBAS that COSISS members come from, by registration-number prefix. Used for filters. */
export const PROGRAMMES: Record<string, string> = { BIS: "BSc Information Systems", BCS: "BSc Computer Science", BAC: "BSc Accounting and IT", BIT: "BSc Information Technology" };

export type EventStatus = "published" | "draft" | "cancelled" | "past";
export type EventRecord = {
  id: string; title: string; summary: string; date: string; endTime: string; venue: string;
  capacity: number; priceMember: number | null; priceNonMember: number | null; membersOnly: boolean;
  deadline: string; status: EventStatus; mode: "register" | "apply";
  description?: string; bannerId?: string | null; updatedAt?: string;
};
