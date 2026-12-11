import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "../../../../lib/auth/dal";
import { record } from "../../../../lib/auth/store";
import { filterDonations } from "../../../../lib/data/donations";
import { DONOR_TYPE_LABEL, formatPhone } from "../../../../lib/donations/schema";
import { clientOf } from "../../../../lib/payments/request";
import { toCsv } from "../../../../lib/csv";

/** Export exactly the filtered donations; the export is audited. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required", { status: 401 });
  if (!user.permissions.includes("finance.view")) return new NextResponse("You don't have permission to export donations.", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const rows = filterDonations({ q: sp.get("q") ?? "", status: sp.get("status") ?? "", type: sp.get("type") ?? "" });
  const csv = toCsv(["Reference", "Started", "Name", "Phone", "Student or not", "Occupation", "Amount (MWK)", "Status", "Paid", "Channel", "Payment reference", "Provider reference", "Note"],
    rows.map((d) => [d.ref, d.createdAt.replace("T", " "), d.name, formatPhone(d.phone).replace(/^\+265 /, "0"), DONOR_TYPE_LABEL[d.donorType], d.occupation ?? "", d.amount, d.status, d.paidAt?.replace("T", " ") ?? "", d.channel ?? "", d.paymentRef ?? "", d.providerRef ?? "", d.note ?? ""]));
  record({ userId: user.id, who: user.name, action: "export_donations", ...clientOf(req), detail: `${rows.length} rows` });
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cosiss-donations.csv"', "Cache-Control": "no-store" } });
}
