import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { DonateForm } from "../../../components/donate/donate-form";
import { activeProvider } from "../../../lib/payments/provider";

export const metadata: Metadata = { title: "Donate | COSISS", description: "Support the computing society at MUBAS with a donation." };

/** Reads the payment settings at request time, so switching PayChangu on needs no rebuild. */
async function Form() {
  await connection();
  return <DonateForm online={activeProvider() !== null} />;
}

/** Donations from anyone, student or not, with or without an account. */
export default function DonatePage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 pt-32 lg:grid-cols-[minmax(0,1fr)_32rem] lg:gap-20 lg:px-10 lg:pt-40">
      <div>
        <h1 className="display text-[clamp(3rem,8vw,6rem)]">Support <span className="text-primary">COSISS.</span></h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Your donation goes to the society&apos;s workshops, events and student projects. Anyone can give: students, alumni, lecturers, families and friends.
        </p>
        <dl className="mt-12 hidden max-w-xl gap-6 sm:grid sm:grid-cols-3">
          {[
            ["No account needed", "Just your name, phone number and the amount."],
            ["Any amount", "Pick a suggested amount or type your own."],
            ["A reference for you", "Every donation gets one, so you can follow it up."],
          ].map(([t, d]) => (
            <div key={t} className="border-t border-foreground pt-3">
              <dt className="font-semibold">{t}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
      <section aria-labelledby="donate-form" className="border-t-2 border-foreground pt-6">
        <h2 id="donate-form" className="font-display text-2xl font-extrabold tracking-tight">Make a donation</h2>
        <div className="mt-6">
          <Suspense fallback={<div className="h-[36rem]" aria-hidden="true" />}><Form /></Suspense>
        </div>
      </section>
    </div>
  );
}
