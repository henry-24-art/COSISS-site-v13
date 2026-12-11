import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "../../../../lib/auth/dal";
import { filterRegister } from "../../../../lib/demo/reports";
import { outstandingFor } from "../../../../lib/demo/db";
import { describeDevice, record } from "../../../../lib/auth/store";
import { toCsv } from "../../../../lib/csv";

/** MEM-06/MEM-09: CSV export with the same filters as the list. Permission checked here, every export audited. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required", { status: 401 });
  if (!user.permissions.includes("members.export")) return new NextResponse("You don't have permission to export members.", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const rows = filterRegister({ q: sp.get("q") ?? "", status: sp.get("status") ?? "", programme: sp.get("programme") ?? "", joined: sp.get("joined") ?? "" });
  const csv = toCsv(["Name", "Registration number", "Email", "Programme", "Year of study", "Status", "Member number", "Year joined", "Outstanding invoices"],
    rows.map((r) => [r.name, r.regNo ?? "", r.email, r.programme, r.yearOfStudy ?? "", r.membership.state, r.membership.number ?? "", r.membership.since ?? "", outstandingFor(r.id).length]));
  const h = await headers();
  record({ userId: user.id, who: user.name, action: "export_members", ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? ""), detail: `${rows.length} rows` });
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cosiss-members.csv"', "Cache-Control": "no-store" } });
}
