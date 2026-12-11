import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "../../../../lib/auth/dal";
import { describeDevice, record } from "../../../../lib/auth/store";
import { PERIOD_LABEL, filterPayments, type Period } from "../../../../lib/data/reports";
import { toCsv } from "../../../../lib/csv";

/** FIN-02: export exactly the filtered payments; the export is audited. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required", { status: 401 });
  if (!user.permissions.includes("finance.view")) return new NextResponse("You don't have permission to export payments.", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const period = (Object.keys(PERIOD_LABEL).includes(sp.get("period") ?? "") ? sp.get("period") : "year") as Period;
  const rows = filterPayments({ status: sp.get("status") ?? "", source: sp.get("source") ?? "", channel: sp.get("channel") ?? "", period });
  const csv = toCsv(["Date", "Payer", "For", "Source", "Channel", "Reference", "Invoice", "Amount (MWK)", "Fee (MWK)", "Status", "Note"],
    rows.map((p) => [p.at.replace("T", " "), p.payer, p.source, p.sourceKind, p.channel, p.ref, p.invoice ?? "", p.amount, p.fee, p.status, p.note ?? ""]));
  const h = await headers();
  record({ userId: user.id, who: user.name, action: "export_payments", ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? ""), detail: `${rows.length} rows, ${PERIOD_LABEL[period]}` });
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cosiss-payments.csv"', "Cache-Control": "no-store" } });
}
