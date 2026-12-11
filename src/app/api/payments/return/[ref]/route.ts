import { NextResponse } from "next/server";
import { donationByRef } from "../../../../../lib/data/donations";
import { syncDonation } from "../../../../../lib/payments/sync";
import { siteOrigin } from "../../../../../lib/site-origin";
import { syncFromRemote } from "../../../../../lib/data/persist";

/** Where the provider's checkout sends the payer back (both callback_url and return_url point here).
 *  The query string it adds (tx_ref, status) is ignored: the payment is checked with the provider, then the
 *  payer lands on the thank-you page, which shows what was confirmed. */
async function handle(ref: string) {
  const origin = await siteOrigin();
  await syncFromRemote();
  const d = donationByRef(ref.toUpperCase());
  if (!d) return NextResponse.redirect(`${origin}/donate`, 303);
  await syncDonation(d, "return");
  return NextResponse.redirect(`${origin}/donate/thanks?ref=${d.ref}`, 303);
}

export async function GET(_req: Request, { params }: { params: Promise<{ ref: string }> }) { return handle((await params).ref); }
export async function POST(_req: Request, { params }: { params: Promise<{ ref: string }> }) { return handle((await params).ref); }
