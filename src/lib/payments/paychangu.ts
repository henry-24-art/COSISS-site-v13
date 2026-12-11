import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { CheckoutInput, PaymentProvider, Verification } from "./provider";

/** PayChangu (Malawi: Airtel Money, TNM Mpamba, cards), standard hosted checkout.
 *  Docs: developer.paychangu.com, "Standard Checkout", "Transaction verification" and "Webhooks".
 *  - Start:   POST {API}/payment with Bearer secret key; the reply holds data.checkout_url.
 *  - Verify:  GET  {API}/verify-payment/{tx_ref}; paid when status and data.status are "success",
 *             and data.tx_ref, data.currency and data.amount match what we asked for.
 *  - Webhook: header "Signature" = HMAC-SHA256 (hex) of the raw body with the webhook secret.
 *  Env: PAYCHANGU_SECRET_KEY, PAYCHANGU_WEBHOOK_SECRET, optional PAYCHANGU_API_URL (default https://api.paychangu.com). */

const api = () => (process.env.PAYCHANGU_API_URL || "https://api.paychangu.com").replace(/\/$/, "");
const auth = () => ({ Accept: "application/json", Authorization: `Bearer ${process.env.PAYCHANGU_SECRET_KEY ?? ""}` });

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${api()}${path}`, { ...init, headers: { ...auth(), ...(init?.body ? { "Content-Type": "application/json" } : {}) }, signal: AbortSignal.timeout(15_000), cache: "no-store" });
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !body) throw new Error(`PayChangu ${path} answered ${res.status}: ${body ? JSON.stringify(body).slice(0, 300) : "no JSON"}`);
  return body;
}

function channelOf(auth: Record<string, unknown> | undefined): Verification["channel"] {
  const c = String(auth?.channel ?? "").toLowerCase();
  const p = String(auth?.provider ?? "").toLowerCase();
  if (c.includes("card")) return "Card";
  if (p.includes("airtel") || c.includes("airtel")) return "Airtel Money";
  if (p.includes("tnm") || p.includes("mpamba") || c.includes("mpamba")) return "TNM Mpamba";
  if (c.includes("bank")) return "Bank";
  return undefined;
}

export const paychangu: PaymentProvider = {
  id: "paychangu",

  async createCheckout(i: CheckoutInput) {
    const [first, ...rest] = i.name.trim().split(/\s+/);
    const body = await call("/payment", {
      method: "POST",
      body: JSON.stringify({
        amount: i.amount, currency: i.currency, tx_ref: i.txRef,
        first_name: first, last_name: rest.join(" ") || first, ...(i.email ? { email: i.email } : {}),
        callback_url: i.callbackUrl, return_url: i.returnUrl,
        customization: { title: i.title, description: i.description }, meta: i.meta ?? {},
      }),
    });
    const url = (body.data as { checkout_url?: string } | undefined)?.checkout_url;
    if (body.status !== "success" || !url) throw new Error(`PayChangu did not return a checkout page: ${JSON.stringify(body).slice(0, 300)}`);
    return { checkoutUrl: url };
  },

  async verify(txRef: string) {
    const body = await call(`/verify-payment/${encodeURIComponent(txRef)}`);
    const d = (body.data ?? {}) as Record<string, unknown>;
    const status = String(d.status ?? "").toLowerCase();
    const state: Verification["state"] = body.status === "success" && status === "success" ? "paid"
      : ["failed", "cancelled", "canceled", "expired", "declined"].includes(status) ? "failed" : "pending";
    return {
      state, txRef: String(d.tx_ref ?? ""), amount: Number(d.amount ?? 0), currency: String(d.currency ?? ""),
      channel: channelOf(d.authorization as Record<string, unknown> | undefined), providerRef: d.reference ? String(d.reference) : undefined, raw: body,
    };
  },

  checkWebhook(rawBody: string, headers: Headers) {
    const secret = process.env.PAYCHANGU_WEBHOOK_SECRET;
    const given = headers.get("signature") ?? "";
    if (!secret || !given) return false;
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const a = Buffer.from(given.trim().toLowerCase()); const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  },

  webhookTxRef(payload: unknown) {
    const p = (payload ?? {}) as Record<string, unknown>;
    const d = (p.data ?? {}) as Record<string, unknown>;
    const ref = p.tx_ref ?? d.tx_ref ?? p.reference ?? (p.meta as Record<string, unknown> | undefined)?.ref;
    return ref ? String(ref) : null;
  },
};
