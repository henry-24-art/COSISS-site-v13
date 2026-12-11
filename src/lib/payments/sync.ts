import "server-only";
import { record } from "../auth/store";
import { applyVerification } from "../data/donations";
import type { Donation } from "../data/db";
import { activeProvider } from "./provider";

/** Asks the provider about a pending online donation and applies the answer (webhook, return page and status
 *  checks all come through here). Returns the donation's status afterwards; errors leave it unchanged. */
export async function syncDonation(d: Donation, via: "webhook" | "return" | "status check") {
  const provider = activeProvider();
  if (!provider || d.provider !== "paychangu" || d.status === "paid" || d.status === "cancelled") return d.status;
  try {
    const result = applyVerification(d, await provider.verify(d.ref));
    if (result === "paid") record({ userId: null, who: d.name, action: "donation_paid", ip: provider.id, device: `PayChangu (${via})`, detail: `${d.ref}, MWK ${d.amount}, ${d.channel}` });
    if (result === "mismatch") console.warn(`[payments] ${d.ref}: ${d.note}`);
  } catch (e) {
    console.error(`[payments] Could not verify ${d.ref} (${via}):`, e instanceof Error ? e.message : e);
    if (via === "webhook") throw e;
  }
  return d.status;
}
