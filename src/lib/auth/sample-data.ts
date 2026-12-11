import "server-only";
import { randomBytes, scryptSync } from "node:crypto";
import type { RoleId } from "./permissions";

/** SAMPLE DATA ONLY. Until the Go API exists, these accounts and records stand in for the database.
 *  Passwords are hashed with scrypt at start-up; the plain text below exists only so the sign-in page can list the demo logins.
 *  Replace this file with API calls (lib/api) when the backend is ready. */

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
  roles: RoleId[];
  membership: { state: MembershipState; number?: string; validUntil?: string; since?: number };
  ban?: { reason: string; until: string | null };
  salt: string;
  passwordHash: string;
};

function make(u: Omit<SampleUser, "salt" | "passwordHash">, password: string): SampleUser {
  const salt = randomBytes(16).toString("hex");
  return { ...u, salt, passwordHash: scryptSync(password, salt, 32).toString("hex") };
}

/** Logins shown on the sign-in page while the project is in demo mode. */
export const DEMO_LOGINS = [
  { label: "Member (active)", identifier: "BIS/25/ODL/060", password: "Member#2026" },
  { label: "New user (first invoice unpaid)", identifier: "thoko", password: "Thoko#2026" },
  { label: "Admin (Innovations Director)", identifier: "admin", password: "Admin#2026" },
  { label: "Treasurer", identifier: "treasurer", password: "Treasurer#2026" },
  { label: "Super admin (lead developer)", identifier: "lead@cosiss.example", password: "Super#2026" },
  { label: "Suspended account", identifier: "blocked", password: "Blocked#2026" },
] as const;

export const USERS: SampleUser[] = [
  make({ id: "u-001", name: "Chikondi Banda", regNo: "BIS/25/ODL/060", username: "chikondi", email: "chikondi.banda@example.mw", emailVerified: true, phone: "+265 999 000 111", programme: "BSc Information Systems (ODL)", department: "ICT", yearOfStudy: 2, roles: ["member"], membership: { state: "active", number: "COS-2026-0042", validUntil: "2027-09-30", since: 2025 } }, "Member#2026"),
  make({ id: "u-002", name: "Thoko Phiri", regNo: "BCS/26/014", username: "thoko", email: "thoko.phiri@example.mw", emailVerified: true, phone: "+265 888 000 222", programme: "BSc Computer Science", department: "ICT", yearOfStudy: 1, roles: ["registered"], membership: { state: "pending" } }, "Thoko#2026"),
  make({ id: "u-003", name: "Kondwani Chirwa", regNo: "BIS/23/011", username: "admin", email: "kondwani.chirwa@example.mw", emailVerified: true, phone: "+265 999 000 333", programme: "BSc Information Systems", department: "ICT", yearOfStudy: 4, roles: ["admin", "executive", "member"], membership: { state: "active", number: "COS-2024-0007", validUntil: "2027-09-30", since: 2023 } }, "Admin#2026"),
  make({ id: "u-004", name: "Tadala Mwale", regNo: "BAC/24/032", username: "treasurer", email: "tadala.mwale@example.mw", emailVerified: true, phone: "+265 888 000 444", programme: "BSc Accounting and IT", department: "ICT", yearOfStudy: 3, roles: ["treasurer", "executive", "member"], membership: { state: "active", number: "COS-2025-0019", validUntil: "2027-09-30", since: 2024 } }, "Treasurer#2026"),
  make({ id: "u-005", name: "Lead Developer", username: "lead", email: "lead@cosiss.example", emailVerified: true, phone: "+265 999 000 555", programme: "BSc Computer Science", department: "ICT", yearOfStudy: 4, roles: ["super_admin", "member"], membership: { state: "active", number: "COS-2023-0001", validUntil: "2027-09-30", since: 2023 } }, "Super#2026"),
  make({ id: "u-006", name: "Blocked Example", regNo: "BIS/24/099", username: "blocked", email: "blocked@example.mw", emailVerified: true, phone: "+265 888 000 666", programme: "BSc Information Systems", department: "ICT", yearOfStudy: 2, roles: ["registered"], membership: { state: "lapsed", number: "COS-2024-0088" }, ban: { reason: "Repeated payment attempts with a stolen mobile-money account (sample).", until: null } }, "Blocked#2026"),
];

export type SampleInvoice = { number: string; description: string; amount: number; status: "outstanding" | "paid" | "void"; due: string; paidOn?: string };
export const INVOICES: Record<string, SampleInvoice[]> = {
  "u-001": [
    { number: "COS-INV-2026-00042", description: "Membership 2026/27", amount: 5000, status: "paid", due: "2026-10-15", paidOn: "2026-10-02" },
    { number: "COS-INV-2025-00031", description: "Membership 2025/26", amount: 5000, status: "paid", due: "2025-10-15", paidOn: "2025-10-09" },
  ],
  "u-002": [{ number: "COS-INV-2026-00057", description: "Membership 2026/27", amount: 5000, status: "outstanding", due: "2026-12-20" }],
};

export type SampleEvent = { id: string; title: string; date: string; venue: string; price: number | null };
export const EVENTS: SampleEvent[] = [
  { id: "e-1", title: "COSISS Hackathon 2027 (sample)", date: "2027-01-23", venue: "MUBAS Chichiri, Lab B14", price: 3000 },
  { id: "e-2", title: "Intro to Git and GitHub workshop (sample)", date: "2026-12-18", venue: "MUBAS Chichiri, Lab A02", price: null },
  { id: "e-3", title: "Alumni career evening (sample)", date: "2027-02-06", venue: "MUBAS Chichiri, Main Hall", price: null },
];

export const TICKETS: Record<string, { event: string; date: string; type: string; ref: string }[]> = {
  "u-001": [{ event: "Intro to Git and GitHub workshop (sample)", date: "2026-12-18", type: "Free", ref: "TKT-7F3K2Q" }],
  "u-003": [{ event: "COSISS Hackathon 2027 (sample)", date: "2027-01-23", type: "Organiser", ref: "TKT-ADM001" }],
};

export const ANNOUNCEMENTS = [
  { id: "a-1", title: "Membership 2026/27 is open", body: "Pay your invoice from the dashboard to unlock member pricing and members-only events." },
  { id: "a-2", title: "Hackathon registration opens soon", body: "Dates and ticket prices will be announced by the Events Director (sample text)." },
];

export type RegisterRow = { id: string; name: string; regNo: string; programme: string; yearOfStudy: number; state: MembershipState; yearJoined: number; invoice: "paid" | "outstanding" | "none" | "void" };
const PROGS = ["BIS", "BCS", "BAC", "BIT"];
const NAMES = ["Chikondi Banda", "Thoko Phiri", "Kondwani Chirwa", "Tadala Mwale", "Mphatso Kamanga", "Limbani Gondwe", "Chisomo Nyirenda", "Yamikani Mbewe", "Madalitso Lungu", "Takondwa Zulu", "Temwa Msiska", "Gift Kachingwe", "Esther Jere", "Patrick Mhone", "Ruth Chimwala", "Joseph Mkandawire", "Fatsani Moyo", "Blessings Tembo", "Mercy Kumwenda", "Innocent Banda", "Chifundo Salima", "Wezi Kaunda", "Dalitso Msowoya", "Precious Ngwira"];
const STATES: MembershipState[] = ["active", "active", "active", "active", "renewal_due", "grace", "lapsed", "pending", "alumni", "active"];
export const REGISTER: RegisterRow[] = NAMES.map((name, i) => {
  const state = STATES[i % STATES.length];
  const prog = PROGS[i % PROGS.length];
  const yy = 22 + (i % 5);
  return {
    id: `m-${String(i + 1).padStart(3, "0")}`, name, regNo: `${prog}/${yy}/${String(10 + i * 3).padStart(3, "0")}`, programme: { BIS: "Information Systems", BCS: "Computer Science", BAC: "Accounting and IT", BIT: "Information Technology" }[prog]!,
    yearOfStudy: 1 + (i % 4), state, yearJoined: 2023 + (i % 4),
    invoice: state === "pending" ? "outstanding" : state === "renewal_due" || state === "grace" ? "outstanding" : state === "lapsed" ? "void" : "paid",
  };
});
