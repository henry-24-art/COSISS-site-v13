"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck, Send } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { resetSchema, type ResetValues } from "../../lib/auth/schemas";
import { requestPasswordReset } from "../../app/(auth)/actions";
import { asm } from "./auth-header";

/** AUTH-06: ask for a reset link. The answer is the same whether or not the account exists. */
export function ResetForm() {
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const form = useForm<ResetValues>({ resolver: zodResolver(resetSchema), defaultValues: { identifier: "" } });

  const onSubmit = (values: ResetValues) => start(async () => {
    const r = await requestPasswordReset(values);
    if (r.status === "error") form.setError("identifier", { message: r.message });
    else setSent(true);
  });

  if (sent) {
    return (
      <div role="status" className="asm rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center" style={asm(0, 30, 0, 0)}>
        <MailCheck className="mx-auto size-8 text-emerald-700" aria-hidden="true" />
        <p className="mt-3 font-semibold">If an account exists, we&apos;ve sent an email.</p>
        <p className="mt-1 text-sm text-muted-foreground">The link works once and expires after 60 minutes. Check your spam folder too. (Prototype: no email is actually sent.)</p>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormField control={form.control} name="identifier" render={({ field }) => (
          <FormItem className="asm" style={asm(-90, -30, -6, 0.2)}>
            <FormLabel>Username or email</FormLabel>
            <FormControl><Input autoComplete="username" autoCapitalize="none" spellCheck={false} className="h-12 text-base" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <Button type="submit" variant="gold" size="lg" className="asm w-full" style={asm(0, 70, 0, 0.3)} disabled={pending}>
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5" aria-hidden="true" />}
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
    </Form>
  );
}
