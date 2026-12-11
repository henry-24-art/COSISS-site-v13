import { MANUAL_INSTRUCTIONS, donationSchema } from "../../../lib/donations/schema";
import { createDonation, publicDonation, setDonationStatus } from "../../../lib/data/donations";
import { saveRecords } from "../../../lib/data/db";
import { overLimit, record } from "../../../lib/auth/store";
import { activeProvider } from "../../../lib/payments/provider";
import { apiError, clientOf, json } from "../../../lib/payments/request";
import { siteOrigin } from "../../../lib/site-origin";
import { syncFromRemote } from "../../../lib/data/persist";

/** POST /api/donations: start a donation. Anyone can call it; no account needed.
 *  Body (JSON): { name, phone, donorType: "student" | "non_student", occupation?, amount }  (amount in whole MWK)
 *  201: { donation: { ref, status: "pending", amount, currency, createdAt, paidAt, provider }, checkoutUrl, statusUrl, thanksUrl, instructions? }
 *       With PayChangu switched on, send the payer to checkoutUrl. Without it, show the instructions.
 *  400: { error: { code: "invalid", field, message } }   429: too many requests   502: the provider is unavailable */
export async function POST(req: Request) {
  const { ip, device } = clientOf(req);
  if (overLimit(`donate:${ip}`, 10)) return apiError(429, "rate_limited", "Too many donations from this connection. Please wait 15 minutes and try again.");

  let body: unknown;
  try { body = await req.json(); } catch { return apiError(400, "invalid_json", "Send the details as JSON."); }
  const parsed = donationSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return apiError(400, "invalid", issue.message, issue.path[0] ? String(issue.path[0]) : undefined);
  }

  const provider = activeProvider();
  await syncFromRemote(); // the next reference number comes from the saved records
  const d = createDonation(parsed.data, provider ? "paychangu" : "manual");
  record({ userId: null, who: d.name, action: "donation_started", ip, device, detail: `${d.ref}, MWK ${d.amount}, ${provider ? "online" : "pay the Treasurer"}` });

  const origin = await siteOrigin();
  const links = { statusUrl: `${origin}/api/donations/${d.ref}`, thanksUrl: `${origin}/donate/thanks?ref=${d.ref}` };
  if (!provider) return json({ donation: publicDonation(d), checkoutUrl: null, ...links, instructions: MANUAL_INSTRUCTIONS }, 201);

  try {
    const back = `${origin}/api/payments/return/${d.ref}`;
    const { checkoutUrl } = await provider.createCheckout({
      txRef: d.ref, amount: d.amount, currency: d.currency, name: d.name, title: "Donation to COSISS",
      description: `Donation ${d.ref}`, callbackUrl: back, returnUrl: back, meta: { ref: d.ref, kind: "donation" },
    });
    d.checkoutUrl = checkoutUrl; saveRecords();
    return json({ donation: publicDonation(d), checkoutUrl, ...links }, 201);
  } catch (e) {
    console.error(`[payments] Could not start checkout for ${d.ref}:`, e instanceof Error ? e.message : e);
    setDonationStatus(d, "failed", "The online checkout could not be started.");
    return apiError(502, "provider_unavailable", "Online payment isn't available right now. Please try again in a few minutes.");
  }
}
