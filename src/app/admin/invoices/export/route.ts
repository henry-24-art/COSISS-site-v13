import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "../../../../lib/auth/dal";
import { describeDevice, record } from "../../../../lib/auth/store";
import { userById } from "../../../../lib/data/db";
import { filterInvoices } from "../../../../lib/data/reports";
import { toCsv } from "../../../../lib/csv";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required", { status: 401 });
  if (!user.permissions.includes("finance.view")) return new NextResponse("You don't have permission to export invoices.", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const rows = filterInvoices({ q: sp.get("q") ?? "", status: sp.get("status") ?? "", year: sp.get("year") ?? "", programme: sp.get("programme") ?? "" });
  const csv = toCsv(["Invoice", "Member", "Registration number", "Description", "Issued", "Due", "Amount (MWK)", "Status", "Paid on", "Channel", "Void reason"],
    rows.map((i) => { const u = userById(i.userId); return [i.number, u?.name ?? "", u?.regNo ?? "", i.description, i.issuedOn, i.due, i.amount, i.status, i.paidOn ?? "", i.channel ?? "", i.voidReason ?? ""]; }));
  const h = await headers();
  record({ userId: user.id, who: user.name, action: "export_invoices", ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? ""), detail: `${rows.length} rows` });
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cosiss-invoices.csv"', "Cache-Control": "no-store" } });
}
