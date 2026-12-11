import { donationByRef, publicDonation } from "../../../../lib/data/donations";
import { overLimit } from "../../../../lib/auth/store";
import { syncDonation } from "../../../../lib/payments/sync";
import { apiError, clientOf, json } from "../../../../lib/payments/request";
import { syncFromRemote } from "../../../../lib/data/persist";

/** GET /api/donations/{ref}: where a donation stands. Public, so it returns no name or phone number.
 *  200: { donation: { ref, status: "pending" | "paid" | "failed" | "cancelled", amount, currency, createdAt, paidAt, provider } }
 *  A pending online donation is checked with the provider first, so polling this also settles missed webhooks. */
export async function GET(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  await syncFromRemote();
  const d = donationByRef(ref.toUpperCase());
  if (!d) return apiError(404, "not_found", "No donation with this reference.");
  if (d.status === "pending" && !overLimit(`donation-check:${clientOf(req).ip}`, 60)) await syncDonation(d, "status check");
  return json({ donation: publicDonation(d) });
}
