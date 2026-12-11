"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { setupSchema, type SetupValues } from "../../lib/auth/schemas";
import { createFirstAdmin } from "../../app/(auth)/actions";
import { asm } from "./auth-header";
import { PasswordInput } from "./password-field";
import { AuthSuccess } from "./auth-success";

/** First admin account. Same card, fields and motion as sign-up. */
export function SetupForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const form = useForm<SetupValues>({ resolver: zodResolver(setupSchema), defaultValues: { code: "", name: "", username: "", email: "", password: "", confirm: "" } });

  const onSubmit = (values: SetupValues) => {
    setError(null);
    start(async () => {
      const r = await createFirstAdmin(values);
      if (r.status === "error") { if (r.field) form.setError(r.field, { message: r.message }); else setError(r.message); return; }
      setDone(true);
      await new Promise((res) => setTimeout(res, 1300));
      window.dispatchEvent(new CustomEvent("cosiss:wave", { detail: { href: r.to, scene: "admin" } }));
    });
  };

  const text = "h-12 text-base";
  const fields: { name: keyof SetupValues; label: string; hint?: string; type?: "password"; auto?: string; d: number }[] = [
    { name: "code", label: "Setup code", hint: "Printed in the server log when you open this page.", d: 0.2 },
    { name: "name", label: "Full name", auto: "name", d: 0.24 },
    { name: "username", label: "Username", auto: "username", d: 0.28 },
    { name: "email", label: "Email", auto: "email", d: 0.32 },
    { name: "password", label: "Password", hint: "At least 12 characters, with a letter and a number.", type: "password", d: 0.36 },
    { name: "confirm", label: "Confirm password", type: "password", d: 0.4 },
  ];

  return (
    <div className="relative">
      {done && <AuthSuccess title="Admin account created" message="Taking you to the admin console." />}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
          {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span>{error}</span></p>}
          {fields.map((f, i) => (
            <FormField key={f.name} control={form.control} name={f.name} render={({ field }) => (
              <FormItem className="asm" style={asm(i % 2 ? 90 : -90, -20 + i * 10, i % 2 ? 5 : -5, f.d)}>
                <FormLabel>{f.label}</FormLabel>
                <FormControl>{f.type === "password" ? <PasswordInput autoComplete="new-password" {...field} /> : <Input autoComplete={f.auto ?? "off"} autoCapitalize={f.name === "name" ? "words" : "none"} spellCheck={false} className={text} {...field} />}</FormControl>
                {f.hint && <FormDescription>{f.hint}</FormDescription>}
                <FormMessage />
              </FormItem>
            )} />
          ))}
          <Button type="submit" variant="gold" size="lg" className="asm w-full" style={asm(0, 70, 0, 0.48)} disabled={pending}>
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ShieldCheck className="size-5" aria-hidden="true" />}
            {pending ? "Creating the account" : "Create admin account"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
