"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../lib/auth/dal";
import { describeDevice, record } from "../../lib/auth/store";
import { settleInvoice, voidInvoice, type Channel } from "../../lib/demo/db";

async function who() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? "") };
}

/** BIL-06: void an unpaid invoice, with a reason. Cancels the application it belongs to (MEM-11). Audited. */
export async function voidInvoiceAction(number: string, formData: FormData) {
  const admin = await requireAdmin(`/admin/invoices/${number}`, "invoices.void");
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) redirect(`/admin/invoices/${number}?error=reason`);
  const inv = voidInvoice(number, reason);
  if (inv) record({ userId: admin.id, who: admin.name, action: "invoice_voided", ...(await who()), detail: `${number}: ${reason}` });
  revalidatePath("/", "layout");
  redirect(`/admin/invoices/${number}?done=voided`);
}

/** MEM-03 / FIN-08: the Treasurer records cash or a bank deposit against an invoice. Paid in full only (Q15). Audited. */
export async function recordPaymentAction(number: string, formData: FormData) {
  const admin = await requireAdmin(`/admin/invoices/${number}`, "payments.record");
  const channel: Channel = formData.get("channel") === "Bank" ? "Bank" : "Cash";
  const inv = settleInvoice(number, channel, admin.id);
  if (inv) record({ userId: admin.id, who: admin.name, action: "payment_recorded", ...(await who()), detail: `${number}: ${channel}, MWK ${inv.amount}` });
  revalidatePath("/", "layout");
  redirect(`/admin/invoices/${number}?done=recorded`);
}
