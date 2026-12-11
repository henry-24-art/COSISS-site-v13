"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { recoverSchema, type RecoverValues } from "../../lib/auth/schemas";
import { recoverAdmin } from "../../app/(auth)/actions";
import { asm } from "./auth-header";
import { PasswordInput } from "./password-field";
import { AuthSuccess } from "./auth-success";

/** New password for a super admin, with the recovery code. Shows the username before moving on. */
export function RecoverForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string | null>(null);
  const form = useForm<RecoverValues>({ resolver: zodResolver(recoverSchema), defaultValues: { code: "", identifier: "", password: "", confirm: "" } });

  const onSubmit = (values: RecoverValues) => {
    setError(null);
    start(async () => {
      const r = await recoverAdmin(values);
      if (r.status === "error") { if (r.field) form.setError(r.field, { message: r.message }); else setError(r.message); return; }
      setDone(r.username);
      await new Promise((res) => setTimeout(res, 4000));
      window.dispatchEvent(new CustomEvent("cosiss:wave", { detail: { href: r.to, scene: "admin" } }));
    });
  };

  const fields: { name: keyof RecoverValues; label: string; hint?: string; type?: "password"; d: number }[] = [
    { name: "code", label: "Recovery code", hint: "The value of ADMIN_RECOVERY_CODE in the site's settings.", d: 0.2 },
    { name: "identifier", label: "Username or email (optional)", hint: "Leave empty if there's only one super admin.", d: 0.24 },
    { name: "password", label: "New password", hint: "At least 12 characters, with a letter and a number.", type: "password", d: 0.28 },
    { name: "confirm", label: "Confirm new password", type: "password", d: 0.32 },
  ];

  return (
    <div className="relative">
      {done && <AuthSuccess title="Password changed" message={`Your username is ${done}. Taking you to the admin console.`} />}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
          {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span>{error}</span></p>}
          {fields.map((f, i) => (
            <FormField key={f.name} control={form.control} name={f.name} render={({ field }) => (
              <FormItem className="asm" style={asm(i % 2 ? 90 : -90, -20 + i * 10, i % 2 ? 5 : -5, f.d)}>
                <FormLabel>{f.label}</FormLabel>
                <FormControl>{f.type === "password" ? <PasswordInput autoComplete="new-password" {...field} /> : <Input autoComplete="off" autoCapitalize="none" spellCheck={false} className="h-12 text-base" {...field} />}</FormControl>
                {f.hint && <FormDescription>{f.hint}</FormDescription>}
                <FormMessage />
              </FormItem>
            )} />
          ))}
          <Button type="submit" variant="gold" size="lg" className="asm w-full" style={asm(0, 70, 0, 0.4)} disabled={pending}>
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <KeyRound className="size-5" aria-hidden="true" />}
            {pending ? "Saving the new password" : "Set new password"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
