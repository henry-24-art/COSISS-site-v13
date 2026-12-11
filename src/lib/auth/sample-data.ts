import "server-only";
import { randomBytes, scryptSync } from "node:crypto";
import type { RoleId } from "./permissions";

/** SAMPLE DATA ONLY. Until the Go API exists, these records stand in for the database.
 *  Passwords are hashed with scrypt at start-up; the plain text below exists only so the demo logins can be listed.
 *  lib/demo/db.ts turns these seeds into the live in-memory store the portal and admin console read and change.
 *  Replace both files with API calls (lib/api) when the backend is ready. */

export type MembershipState = "active" | "renewal_due" | "grace" | "lapsed" | "pending" | "alumni" | "none";

export type SampleUser = {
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

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, passwordHash: scryptSync(password, salt, 32).toString("hex") };
}

function make(u: Omit<SampleUser, "salt" | "passwordHash">, password: string): SampleUser {
  return { ...u, ...hashPassword(password) };
}

/** Logins for trying the prototype (also in the README). */
export const DEMO_LOGINS = [
  { label: "Member (active)", identifier: "BIS/25/ODL/060", password: "Member#2026" },
  { label: "New user (first invoice unpaid)", identifier: "thoko", password: "Thoko#2026" },
  { label: "Member in grace", identifier: "grace", password: "Grace#2026" },
  { label: "Admin (Innovations Director)", identifier: "admin", password: "Admin#2026" },
  { label: "Treasurer", identifier: "treasurer", password: "Treasurer#2026" },
  { label: "Super admin (lead developer)", identifier: "lead@cosiss.example", password: "Super#2026" },
  { label: "Suspended account", identifier: "blocked", password: "Blocked#2026" },
] as const;

const YEAR = "2026/27";

export const SEED_USERS: SampleUser[] = [
  make({ id: "u-001", name: "Chikondi Banda", regNo: "BIS/25/ODL/060", username: "chikondi", email: "chikondi.banda@example.mw", emailVerified: true, phone: "+265 999 000 111", programme: "BSc Information Systems (ODL)", department: "ICT", yearOfStudy: 2, academicYear: YEAR, studentStatus: "student", roles: ["member"], membership: { state: "active", number: "COS-2025-0042", validUntil: "2027-09-30", since: 2025 }, createdAt: "2025-10-03" }, "Member#2026"),
  make({ id: "u-002", name: "Thoko Phiri", regNo: "BCS/26/014", username: "thoko", email: "thoko.phiri@example.mw", emailVerified: true, phone: "+265 888 000 222", programme: "BSc Computer Science", department: "ICT", yearOfStudy: 1, academicYear: YEAR, studentStatus: "student", roles: ["registered"], membership: { state: "pending" }, createdAt: "2026-11-28" }, "Thoko#2026"),
  make({ id: "u-003", name: "Kondwani Chirwa", regNo: "BIS/23/011", username: "admin", email: "kondwani.chirwa@example.mw", emailVerified: true, phone: "+265 999 000 333", programme: "BSc Information Systems", department: "ICT", yearOfStudy: 4, academicYear: YEAR, studentStatus: "student", roles: ["admin", "executive", "member"], membership: { state: "active", number: "COS-2023-0007", validUntil: "2027-09-30", since: 2023 }, createdAt: "2023-10-11" }, "Admin#2026"),
  make({ id: "u-004", name: "Tadala Mwale", regNo: "BAC/24/032", username: "treasurer", email: "tadala.mwale@example.mw", emailVerified: true, phone: "+265 888 000 444", programme: "BSc Accounting and IT", department: "ICT", yearOfStudy: 3, academicYear: YEAR, studentStatus: "student", roles: ["treasurer", "executive", "member"], membership: { state: "active", number: "COS-2024-0019", validUntil: "2027-09-30", since: 2024 }, createdAt: "2024-10-08" }, "Treasurer#2026"),
  make({ id: "u-005", name: "Lead Developer", username: "lead", email: "lead@cosiss.example", emailVerified: true, phone: "+265 999 000 555", programme: "BSc Computer Science", department: "ICT", yearOfStudy: 4, academicYear: YEAR, studentStatus: "student", roles: ["super_admin", "member"], membership: { state: "active", number: "COS-2023-0001", validUntil: "2027-09-30", since: 2023 }, createdAt: "2023-09-20" }, "Super#2026"),
  make({ id: "u-006", name: "Blocked Example", regNo: "BIS/24/099", username: "blocked", email: "blocked@example.mw", emailVerified: true, phone: "+265 888 000 666", programme: "BSc Information Systems", department: "ICT", yearOfStudy: 2, academicYear: YEAR, studentStatus: "student", roles: ["registered"], membership: { state: "lapsed", number: "COS-2024-0088", since: 2024 }, ban: { reason: "Repeated payment attempts with a stolen mobile-money account (sample).", until: null }, createdAt: "2024-10-15" }, "Blocked#2026"),
  make({ id: "u-007", name: "Grace Kalua", regNo: "BIT/24/021", username: "grace", email: "grace.kalua@example.mw", emailVerified: true, phone: "+265 999 000 777", programme: "BSc Information Technology", department: "ICT", yearOfStudy: 3, academicYear: YEAR, studentStatus: "student", roles: ["member"], membership: { state: "grace", number: "COS-2024-0031", validUntil: "2026-11-30", since: 2024 }, createdAt: "2024-10-02" }, "Grace#2026"),
];

/* ---------- Generated register: people who can't sign in, but fill the lists, charts and exports ---------- */
const FIRST = ["Mphatso", "Limbani", "Chisomo", "Yamikani", "Madalitso", "Takondwa", "Temwa", "Gift", "Esther", "Patrick", "Ruth", "Joseph", "Fatsani", "Blessings", "Mercy", "Innocent", "Chifundo", "Wezi", "Dalitso", "Precious", "Tiyamike", "Kettie", "Alinafe", "Lusungu", "Thandiwe", "Mayamiko", "Kumbukani", "Tamanda", "Ulemu", "Zikomo"];
const LAST = ["Kamanga", "Gondwe", "Nyirenda", "Mbewe", "Lungu", "Zulu", "Msiska", "Kachingwe", "Jere", "Mhone", "Chimwala", "Mkandawire", "Moyo", "Tembo", "Kumwenda", "Banda", "Salima", "Kaunda", "Msowoya", "Ngwira", "Phiri", "Chirwa"];
export const PROGRAMMES: Record<string, string> = { BIS: "BSc Information Systems", BCS: "BSc Computer Science", BAC: "BSc Accounting and IT", BIT: "BSc Information Technology" };
const PROGS = Object.keys(PROGRAMMES);
const STATES: MembershipState[] = ["active", "active", "active", "active", "active", "renewal_due", "grace", "lapsed", "pending", "alumni", "active", "active", "pending", "lapsed", "none"];

function rng(seed: number) { let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function generatedUsers(count = 72): SampleUser[] {
  const r = rng(2026);
  return Array.from({ length: count }, (_, i) => {
    const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
    const prog = PROGS[i % PROGS.length];
    const state = STATES[i % STATES.length];
    const yy = 22 + (i % 5);
    const since = state === "pending" || state === "none" ? undefined : Math.min(2026, 2022 + (i % 5));
    const n = 100 + i;
    return {
      id: `m-${String(i + 1).padStart(3, "0")}`, name,
      regNo: `${prog}/${yy}/${String(10 + i * 3).padStart(3, "0")}`,
      username: name.toLowerCase().replace(/\s+/g, "."),
      email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.mw`, emailVerified: r() > 0.08,
      phone: `+265 99${Math.floor(r() * 10)} ${String(100 + Math.floor(r() * 899))} ${String(100 + Math.floor(r() * 899))}`,
      programme: PROGRAMMES[prog], department: "ICT",
      yearOfStudy: state === "alumni" ? null : 1 + (i % 4), academicYear: YEAR, studentStatus: state === "alumni" ? "non_student" : "student",
      graduationYear: state === "alumni" ? 2024 + (i % 2) : null,
      roles: state === "pending" || state === "none" ? ["registered"] : ["member"],
      membership: {
        state,
        number: since ? `COS-${since}-${String(n).padStart(4, "0")}` : undefined,
        validUntil: state === "active" || state === "renewal_due" ? "2027-09-30" : state === "grace" ? "2026-11-30" : undefined,
        since,
      },
      createdAt: `${since ?? 2026}-${String(9 + (i % 3)).padStart(2, "0")}-${String(1 + (i % 27)).padStart(2, "0")}`,
      salt: "", passwordHash: "",
    } satisfies SampleUser;
  });
}

export type EventStatus = "published" | "draft" | "cancelled" | "past";
export type SampleEvent = {
  id: string; title: string; summary: string; date: string; endTime: string; venue: string;
  capacity: number; priceMember: number | null; priceNonMember: number | null; membersOnly: boolean;
  deadline: string; status: EventStatus; mode: "register" | "apply";
};
export const SEED_EVENTS: SampleEvent[] = [
  { id: "e-1", title: "COSISS Hackathon 2027", summary: "48 hours, teams of up to four, mentors on call. Apply with your team and idea.", date: "2027-01-23T08:00", endTime: "2027-01-24T18:00", venue: "MUBAS Chichiri, Lab B14", capacity: 120, priceMember: 3000, priceNonMember: 5000, membersOnly: false, deadline: "2027-01-16", status: "published", mode: "apply" },
  { id: "e-2", title: "Intro to Git and GitHub workshop", summary: "Bring a laptop. Branches, pull requests and your first open-source contribution.", date: "2026-12-18T14:00", endTime: "2026-12-18T17:00", venue: "MUBAS Chichiri, Lab A02", capacity: 40, priceMember: null, priceNonMember: null, membersOnly: true, deadline: "2026-12-17", status: "published", mode: "register" },
  { id: "e-3", title: "Alumni career evening", summary: "Alumni working in software, data and fintech share how they got their first jobs.", date: "2027-02-06T17:30", endTime: "2027-02-06T20:00", venue: "MUBAS Chichiri, Main Hall", capacity: 150, priceMember: null, priceNonMember: 1500, membersOnly: false, deadline: "2027-02-05", status: "published", mode: "register" },
  { id: "e-4", title: "Python for data bootcamp", summary: "A Saturday of pandas, notebooks and real Malawian open data.", date: "2026-11-14T09:00", endTime: "2026-11-14T16:00", venue: "MUBAS Chichiri, Lab B14", capacity: 60, priceMember: 1000, priceNonMember: 2500, membersOnly: false, deadline: "2026-11-12", status: "past", mode: "register" },
  { id: "e-5", title: "AI and ethics seminar", summary: "Draft: speakers still to confirm.", date: "2027-03-12T15:00", endTime: "2027-03-12T17:00", venue: "To be confirmed", capacity: 80, priceMember: null, priceNonMember: null, membersOnly: false, deadline: "2027-03-10", status: "draft", mode: "register" },
];

export const ANNOUNCEMENTS = [
  { id: "a-1", title: "Membership 2026/27 is open", body: "Pay your invoice from the dashboard to unlock member pricing and members-only events.", date: "2026-10-01" },
  { id: "a-2", title: "Hackathon applications are open", body: "Form a team of up to four and apply before 16 January. Members pay MWK 3,000.", date: "2026-12-02" },
  { id: "a-3", title: "Git workshop moved to Lab A02", body: "Same date and time, bigger room. Members only.", date: "2026-12-08" },
];

export const SPOTLIGHTS = [
  { id: "s-1", name: "Mphatso Kamanga", title: "Winner, Innovation Award 2026", note: "Built the bus-tracking app now used on the Chichiri shuttle." },
  { id: "s-2", name: "Esther Jere", title: "New mentor", note: "Data analyst at a Blantyre fintech, taking two mentees this term." },
];
