"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, UserPlus } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { signUpSchema, type SignUpValues } from "../../lib/auth/schemas";
import { signUp } from "../../app/(auth)/actions";
import { asm } from "./auth-header";
import { PasswordInput } from "./password-field";
import { AuthSuccess } from "./auth-success";

/** Sign-up (AUTH-01, AUTH-02): the same card, fields, button and motion as sign-in.
 *  Students use their registration number; alumni and partners pick a username instead. */
export function SignUpForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { hasRegNo: "yes", regNo: "", username: "", name: "", email: "", password: "", consent: false },
  });
  const hasRegNo = form.watch("hasRegNo");

  const onSubmit = (values: SignUpValues) => {
    setError(null);
    start(async () => {
      const result = await signUp(values);
      if (result.status === "error") {
        if (result.field) form.setError(result.field, { message: result.message });
        else setError(result.message);
        return;
      }
      setDone(true);
      await new Promise((r) => setTimeout(r, 1300));
      window.dispatchEvent(new CustomEvent("cosiss:wave", { detail: { href: result.to, scene: "account" } }));
    });
  };

  return (
    <div className="relative">
      {done && <AuthSuccess title="Account created" message="Next: finish your profile and pay your membership invoice." />}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span>{error}</span>
            </p>
          )}

          <fieldset className="asm" style={asm(-90, -30, -6, 0.2)}>
            <legend className="text-sm font-semibold">Are you a MUBAS student?</legend>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-[#e9d9a8] bg-[#fffaf0] p-1">
              {([["yes", "Yes, reg. number"], ["no", "No, username"]] as const).map(([v, label]) => (
                <label key={v} className={`cursor-pointer rounded-md px-3 py-2 text-center text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring ${hasRegNo === v ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                  <input type="radio" className="sr-only" value={v} checked={hasRegNo === v} onChange={() => form.setValue("hasRegNo", v)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          {hasRegNo === "yes" ? (
            <FormField control={form.control} name="regNo" render={({ field }) => (
              <FormItem className="asm" style={asm(90, -20, 5, 0.24)}>
                <FormLabel>Registration number</FormLabel>
                <FormControl><Input autoCapitalize="characters" spellCheck={false} placeholder="BIS/25/ODL/060" className="h-12 text-base" {...field} value={field.value ?? ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          ) : (
            <FormField control={form.control} name="username" render={({ field }) => (
              <FormItem className="asm" style={asm(90, -20, 5, 0.24)}>
                <FormLabel>Username</FormLabel>
                <FormControl><Input autoComplete="username" autoCapitalize="none" spellCheck={false} className="h-12 text-base" {...field} value={field.value ?? ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          )}

          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem className="asm" style={asm(-90, 0, -4, 0.28)}>
              <FormLabel>Full name</FormLabel>
              <FormControl><Input autoComplete="name" className="h-12 text-base" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem className="asm" style={asm(90, 10, 4, 0.32)}>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" autoComplete="email" autoCapitalize="none" className="h-12 text-base" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="password" render={({ field }) => (
            <FormItem className="asm" style={asm(-90, 30, -6, 0.36)}>
              <FormLabel>Password</FormLabel>
              <FormControl><PasswordInput autoComplete="new-password" {...field} /></FormControl>
              <FormDescription>At least 10 characters, with a letter and a number.</FormDescription>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="consent" render={({ field }) => (
            <FormItem className="asm" style={asm(0, 40, 0, 0.4)}>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} onBlur={field.onBlur} name={field.name}
                  className="mt-0.5 size-5 shrink-0 accent-[#d6aa28]" />
                <span>I agree that COSISS keeps my details to run my membership, as set out in the society&apos;s privacy notice.</span>
              </label>
              <FormMessage />
            </FormItem>
          )} />
          <Button type="submit" variant="gold" size="lg" className="asm w-full" style={asm(0, 70, 0, 0.44)} disabled={pending}>
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <UserPlus className="size-5" aria-hidden="true" />}
            {pending ? "Creating your account…" : "Create account"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
