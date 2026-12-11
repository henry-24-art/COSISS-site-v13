import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { donationByRef } from "../../../../lib/data/donations";
import { syncDonation } from "../../../../lib/payments/sync";
import { MANUAL_INSTRUCTIONS } from "../../../../lib/donations/schema";
import { dayTime, mwk } from "../../../../lib/format";
import { syncFromRemote } from "../../../../lib/data/persist";

export const metadata: Metadata = { title: "Your donation | COSISS", robots: { index: false } };

/** Shows where one donation stands. Anyone holding the reference can open this, so it shows no name or phone. */
async function Status({ search }: { search: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  await syncFromRemote();
  const sp = await search;
  const ref = String(sp.ref ?? sp.tx_ref ?? "").toUpperCase();
  const d = ref ? donationByRef(ref) : undefined;
  if (!d) return (
    <>
      <h1 className="display text-[clamp(2.6rem,6vw,4.5rem)]">We can&apos;t find that donation.</h1>
      <p className="mt-6 text-muted-foreground">Check the reference, or <Link href="/donate" className="font-semibold text-primary underline-offset-4 hover:underline">start a new donation</Link>.</p>
    </>
  );
  if (d.status === "pending") await syncDonation(d, "return");

  const facts = (
    <dl className="mt-10 grid max-w-2xl gap-6 sm:grid-cols-3">
      {[["Reference", d.ref], ["Amount", mwk(d.amount)], [d.status === "paid" ? "Paid" : "Started", dayTime(d.paidAt ?? d.createdAt)]].map(([k, v]) => (
        <div key={k} className="border-t border-foreground pt-3"><dt className="text-sm text-muted-foreground">{k}</dt><dd className="mt-1 text-xl font-bold">{v}</dd></div>
      ))}
    </dl>
  );

  if (d.status === "paid") return (
    <>
      <p className="flex items-center gap-2 font-semibold text-emerald-700"><CheckCircle2 className="size-5" aria-hidden="true" /> Payment received</p>
      <h1 className="display mt-4 text-[clamp(2.6rem,6vw,4.5rem)]">Thank you.</h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">Your donation helps COSISS run workshops, events and student projects.</p>
      {facts}
      <p className="mt-10"><Link href="/home" className="font-semibold text-primary underline-offset-4 hover:underline">Back to the website</Link></p>
    </>
  );

  if (d.status === "failed" || d.status === "cancelled") return (
    <>
      <p className="flex items-center gap-2 font-semibold text-destructive"><XCircle className="size-5" aria-hidden="true" /> {d.status === "failed" ? "Payment not completed" : "Donation cancelled"}</p>
      <h1 className="display mt-4 text-[clamp(2.6rem,6vw,4.5rem)]">No money was taken.</h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">{d.status === "failed" ? "The payment didn't go through. You can try again whenever you like." : "This donation was cancelled."}</p>
      {facts}
      <p className="mt-10"><Link href="/donate" className="inline-flex h-12 items-center rounded-md border border-accent bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90">Try again</Link></p>
    </>
  );

  return (
    <>
      <p className="flex items-center gap-2 font-semibold text-primary"><Clock className="size-5" aria-hidden="true" /> {d.provider === "manual" ? "Waiting for your payment" : "Waiting for confirmation"}</p>
      <h1 className="display mt-4 text-[clamp(2.6rem,6vw,4.5rem)]">{d.provider === "manual" ? "One more step." : "Almost there."}</h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">
        {d.provider === "manual" ? MANUAL_INSTRUCTIONS : "We haven't had confirmation from PayChangu yet. If you've paid, it usually arrives within a minute."}
      </p>
      {facts}
      <p className="mt-6 max-w-xl text-sm text-muted-foreground">Keep the reference <b className="text-foreground">{d.ref}</b>. You can open this page again at any time to see if the payment has arrived.</p>
      <div className="mt-10 flex flex-wrap gap-3">
        {d.provider === "paychangu" && d.checkoutUrl && <a href={d.checkoutUrl} className="inline-flex h-12 items-center rounded-md border border-accent bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90">Go back to the payment page</a>}
        <Link href={`/donate/thanks?ref=${d.ref}`} prefetch={false} className="inline-flex h-12 items-center rounded-md border border-input px-6 font-semibold hover:border-foreground/40">Check again</Link>
      </div>
    </>
  );
}

export default function DonationThanksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 lg:px-10 lg:pt-40">
      <Suspense fallback={<div className="h-96" aria-hidden="true" />}><Status search={searchParams} /></Suspense>
    </div>
  );
}
