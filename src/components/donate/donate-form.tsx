"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, HeartHandshake, Loader2 } from "lucide-react";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { DONATION_MIN, DONATION_PRESETS, DONOR_TYPE_LABEL, donationSchema, type DonationInput, type DonationValues } from "../../lib/donations/schema";

const kwacha = (n: number) => `MWK ${n.toLocaleString("en-GB")}`;
const choice = "flex h-12 items-center justify-center rounded-md border text-base font-semibold transition-colors focus-within:ring-2 focus-within:ring-ring";
const on = "border-primary bg-primary text-primary-foreground";
const off = "border-input bg-background hover:border-foreground/40";

/** The Donate form. It calls POST /api/donations (the same API a mobile app or another site would use), then
 *  sends the donor to the PayChangu checkout, or to the thank-you page with a reference to pay the Treasurer. */
export function DonateForm({ online }: { online: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const form = useForm<DonationInput, unknown, DonationValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: { name: "", phone: "", donorType: undefined, occupation: "", amount: 5000 },
  });
  const donorType = useWatch({ control: form.control, name: "donorType" });
  const amount = Number(useWatch({ control: form.control, name: "amount" })) || 0;

  const onSubmit = (v: DonationValues) => start(async () => {
    setError(null);
    try {
      const res = await fetch("/api/donations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });
      const body = await res.json();
      if (!res.ok) {
        const f = body?.error?.field as keyof DonationValues | undefined;
        if (res.status === 400 && f && f in v) form.setError(f, { message: body.error.message });
        else setError(body?.error?.message ?? "Something went wrong. Please try again.");
        return;
      }
      if (body.checkoutUrl) window.location.assign(body.checkoutUrl);
      else router.push(`/donate/thanks?ref=${encodeURIComponent(body.donation.ref)}`);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span>{error}</span>
          </p>
        )}

        <FormField control={form.control} name="amount" render={({ field }) => (
          <FormItem>
            <FormLabel>How much would you like to give?</FormLabel>
            <div role="group" aria-label="Suggested amounts" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DONATION_PRESETS.map((p) => (
                <button key={p} type="button" aria-pressed={amount === p} onClick={() => form.setValue("amount", p, { shouldValidate: true })} className={`flex h-12 items-center justify-center whitespace-nowrap rounded-md border px-2 text-[0.95rem] font-semibold transition-colors ${amount === p ? on : off}`}>
                  {kwacha(p)}
                </button>
              ))}
            </div>
            <div className="relative mt-2">
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base font-semibold text-muted-foreground">MWK</span>
              <FormControl>
                <Input type="number" inputMode="numeric" min={DONATION_MIN} step={100} className="h-12 pl-16 text-base" {...field} value={(field.value as number | string | undefined) ?? ""} />
              </FormControl>
            </div>
            <FormDescription>Or type any amount from {kwacha(DONATION_MIN)}.</FormDescription>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Full name</FormLabel><FormControl><Input autoComplete="name" className="h-12 text-base" {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        <FormField control={form.control} name="phone" render={({ field }) => (
          <FormItem>
            <FormLabel>Phone number</FormLabel>
            <FormControl><Input type="tel" autoComplete="tel" placeholder="0991 234 567" className="h-12 text-base" {...field} /></FormControl>
            <FormDescription>So the Treasurer can reach you about your donation.</FormDescription>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="donorType" render={({ field }) => (
          <FormItem>
            <FormLabel id="donor-type">Are you a student?</FormLabel>
            <div role="radiogroup" aria-labelledby="donor-type" className="grid grid-cols-2 gap-2">
              {(["student", "non_student"] as const).map((t) => (
                <label key={t} className={`${choice} cursor-pointer px-4 ${field.value === t ? on : off}`}>
                  <input type="radio" name={field.name} value={t} checked={field.value === t} onChange={() => field.onChange(t)} className="sr-only" />
                  {DONOR_TYPE_LABEL[t]}
                </label>
              ))}
            </div>
            <FormMessage />
          </FormItem>
        )} />

        {donorType === "non_student" && (
          <FormField control={form.control} name="occupation" render={({ field }) => (
            <FormItem>
              <FormLabel>What do you do? <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
              <FormControl><Input autoComplete="organization-title" placeholder="For example: software engineer, alumnus, lecturer" className="h-12 text-base" {...field} value={field.value ?? ""} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        )}

        <button type="submit" disabled={pending} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-md border border-accent bg-accent px-6 text-base font-bold text-accent-foreground transition-colors hover:bg-accent/90 disabled:opacity-60">
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <HeartHandshake className="size-5" aria-hidden="true" />}
          {pending ? "Starting your donation…" : amount >= DONATION_MIN ? `Donate ${kwacha(amount)}` : "Donate"}
        </button>
        <p className="text-sm text-muted-foreground">
          {online
            ? "Next you pay securely with Airtel Money, TNM Mpamba or a card on PayChangu's checkout page."
            : "Next you get a reference number. Pay the Treasurer in cash or by mobile money and quote it."}
        </p>
      </form>
    </Form>
  );
}
