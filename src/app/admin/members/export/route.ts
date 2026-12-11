import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "../../../../lib/auth/dal";
import { REGISTER } from "../../../../lib/auth/sample-data";
import { describeDevice, record } from "../../../../lib/auth/store";

/** MEM-09: CSV export. The permission is checked here on the server, and every export is written to the audit log. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required", { status: 401 });
  if (!user.permissions.includes("members.export")) return new NextResponse("You don't have permission to export members.", { status: 403 });

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const status = req.nextUrl.searchParams.get("status") ?? "";
  const rows = REGISTER.filter((r) => (!status || r.state === status) && (!q || r.name.toLowerCase().includes(q) || r.regNo.toLowerCase().includes(q)));

  // Guard against spreadsheet formula injection: prefix risky leading characters.
  const cell = (v: string | number) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  const csv = [["Name", "Registration number", "Programme", "Year of study", "Status", "Year joined", "Invoice"].join(","),
    ...rows.map((r) => [r.name, r.regNo, r.programme, r.yearOfStudy, r.state, r.yearJoined, r.invoice].map(cell).join(","))].join("\r\n");

  const h = await headers();
  record({ userId: user.id, who: user.name, action: "export_members", ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? ""), detail: `${rows.length} rows` });
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cosiss-members.csv"', "Cache-Control": "no-store" } });
}
