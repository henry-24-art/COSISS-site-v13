import { donationByRef } from "../../../../lib/data/donations";
import { activeProvider } from "../../../../lib/payments/provider";
import { syncDonation } from "../../../../lib/payments/sync";
import { apiError, json } from "../../../../lib/payments/request";
import { syncFromRemote } from "../../../../lib/data/persist";

/** POST /api/payments/webhook: payment events from the provider. Set this URL in the PayChangu dashboard.
 *  The signature is checked against the raw body, and the payment is then re-checked with the provider before
 *  anything is marked paid (PayChangu: "Always re-query"). Answers 200 once handled, so the provider stops retrying;
 *  502 when the provider couldn't be reached to re-check, so it retries later. */
export async function POST(req: Request) {
  const provider = activeProvider();
  if (!provider) return apiError(503, "not_configured", "Online payments are not switched on.");
  const raw = await req.text();
  if (!provider.checkWebhook(raw, req.headers)) return apiError(401, "bad_signature", "Signature missing or wrong.");
  await syncFromRemote();

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return apiError(400, "invalid_json", "Body is not JSON."); }
  const ref = provider.webhookTxRef(payload);
  const d = ref ? donationByRef(ref) : undefined;
  if (!d) return json({ received: true, matched: false });
  try {
    const status = await syncDonation(d, "webhook");
    return json({ received: true, matched: true, ref: d.ref, status });
  } catch {
    return apiError(502, "verify_failed", "Could not re-check the payment with the provider.");
  }
}
