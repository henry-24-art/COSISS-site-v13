"use client";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, ShieldCheck, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { signInSchema, type SignInValues } from "../../lib/auth/schemas";
import { signIn } from "../../app/(auth)/actions";

/** Sign-in form: shadcn Form + react-hook-form + zod, calling a server action (TRD section 11).
 *  On success it asks the wave transition to take the person to the right place. */
export function SignInForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? undefined;
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string | null>(null);
  const form = useForm<SignInValues>({ resolver: zodResolver(signInSchema), defaultValues: { identifier: "", password: "" } });

  const onSubmit = (values: SignInValues) => {
    setError(null);
    start(async () => {
      const result = await signIn(values, next);
      if (result.status === "error") {
        if (result.field) form.setError(result.field, { message: result.message });
        else setError(result.message);
        return;
      }
      setDone(result.scene === "admin" ? "Taking you to the admin console…" : "Taking you to your account…");
      await new Promise((r) => setTimeout(r, 1300)); // let the success message be seen, then the wave
      window.dispatchEvent(new CustomEvent("cosiss:wave", { detail: { href: result.to, scene: result.scene } }));
    });
  };

  return (
    <div className="relative space-y-6">
      {done && (
        <div role="status" className="signin-success absolute inset-0 z-10 grid place-items-center rounded-2xl bg-background/95 text-center">
          <div>
            <div className="signin-check mx-auto grid size-20 place-items-center rounded-full bg-emerald-50 text-emerald-600"><ShieldCheck className="size-10" aria-hidden="true" /></div>
            <p className="display mt-5 text-3xl">Signed in</p>
            <p className="mt-1 text-muted-foreground">{done}</p>
          </div>
        </div>
      )}
      {params.get("signedout") === "all" && (
        <p role="status" className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /> You were signed out of all devices.
        </p>
      )}
      {next && !params.get("signedout") && (
        <p role="status" className="rounded-lg border bg-surface p-3 text-sm text-muted-foreground">Sign in to continue.</p>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span>{error}</span>
            </p>
          )}
          <FormField control={form.control} name="identifier" render={({ field }) => (
            <FormItem className="asm" style={{ "--x": "-90px", "--y": "-30px", "--r": "-6deg", "--d": "0.2s" } as React.CSSProperties}>
              <FormLabel>Registration number, username or email</FormLabel>
              <FormControl><Input autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="BIS/25/ODL/060" className="h-12 text-base" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="password" render={({ field }) => (
            <FormItem className="asm" style={{ "--x": "90px", "--y": "30px", "--r": "6deg", "--d": "0.28s" } as React.CSSProperties}>
              <FormLabel>Password</FormLabel>
              <div className="relative">
                <FormControl><Input type={showPassword ? "text" : "password"} autoComplete="current-password" className="h-12 pr-12 text-base" {...field} /></FormControl>
                <button
                  type="button" onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-md text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )} />
          <Button type="submit" variant="gold" size="lg" className="asm w-full" style={{ "--x": "0px", "--y": "70px", "--r": "0deg", "--d": "0.36s" } as React.CSSProperties} disabled={pending}>
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <LogIn className="size-5" aria-hidden="true" />}
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Form>

    </div>
  );
}
