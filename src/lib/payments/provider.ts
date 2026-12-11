import "server-only";
import { paychangu } from "./paychangu";

/** The payment layer. The site talks to a provider only through this interface, so swapping or adding one
 *  (PayChangu today, another gateway later) touches one file. With no provider configured, payments are
 *  "manual": the person pays the Treasurer, who records it in the admin console. */

export type CheckoutInput = {
  txRef: string; amount: number; currency: "MWK"; name: string; email?: string;
  title: string; description: string; callbackUrl: string; returnUrl: string; meta?: Record<string, string>;
};

/** What the provider says about one payment, after asking it directly (never trust a redirect or webhook alone). */
export type Verification = {
  state: "paid" | "pending" | "failed";
  txRef: string; amount: number; currency: string; channel?: "Airtel Money" | "TNM Mpamba" | "Card" | "Bank"; providerRef?: string; raw?: unknown;
};

export interface PaymentProvider {
  readonly id: "paychangu";
  /** Start a hosted checkout and return the page to send the payer to. */
  createCheckout(input: CheckoutInput): Promise<{ checkoutUrl: string }>;
  /** Ask the provider for the current state of a payment. */
  verify(txRef: string): Promise<Verification>;
  /** True when a webhook really came from the provider (signature over the raw body). */
  checkWebhook(rawBody: string, headers: Headers): boolean;
  /** The tx_ref a webhook is about, if any. */
  webhookTxRef(payload: unknown): string | null;
}

/** The provider in use, or null for manual payments. Set PAYCHANGU_SECRET_KEY to switch PayChangu on. */
export function activeProvider(): PaymentProvider | null {
  return process.env.PAYCHANGU_SECRET_KEY ? paychangu : null;
}

export class ProviderError extends Error {}
