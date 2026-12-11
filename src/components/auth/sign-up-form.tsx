"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, UserPlus } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { ASSOCIATE_RELATIONS, signUpSchema, type SignUpValues } from "../../lib/auth/schemas";
import { signUp } from "../../app/(auth)/actions";
import { asm } from "./auth-header";
import { PasswordInput } from "./password-field";
import { AuthSuccess } from "./auth-success";

/** Sign-up (AUTH-01, AUTH-02). One form, two doors:
 *  kind "student" on /sign-up asks for the MUBAS registration number;
 *  kind "associate" on /sign-up/associate asks for a username and how the person is connected. */
export function SignUpForm({ kind }: { kind: "student" | "associate" }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { kind, regNo: "", username: "", relation: "", name: "", email: "", password: "", confirm: "", consent: false },
  });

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

  const field = "h-12 text-base";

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

          {kind === "student" ? (
            <FormField control={form.control} name="regNo" render={({ field: f }) => (
              <FormItem className="asm" style={asm(90, -20, 5, 0.2)}>
                <FormLabel>Registration number</FormLabel>
                <FormControl><Input autoCapitalize="characters" spellCheck={false} placeholder="BIS/25/ODL/060" className={field} {...f} value={f.value ?? ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          ) : (
            <>
              <FormField control={form.control} name="username" render={({ field: f }) => (
                <FormItem className="asm" style={asm(90, -20, 5, 0.2)}>
                  <FormLabel>Username</FormLabel>
                  <FormControl><Input autoComplete="username" autoCapitalize="none" spellCheck={false} className={field} {...f} value={f.value ?? ""} /></FormControl>
                  <FormDescription>You will sign in with this. Letters, numbers, dots or underscores.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="relation" render={({ field: f }) => (
                <FormItem className="asm" style={asm(-90, -10, -4, 0.24)}>
                  <FormLabel>How are you connected to COSISS?</FormLabel>
                  <FormControl>
                    <select {...f} value={f.value ?? ""}
                      className="flex h-12 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive">
                      <option value="" disabled>Choose one</option>
                      {Object.entries(ASSOCIATE_RELATIONS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </>
          )}

          <FormField control={form.control} name="name" render={({ field: f }) => (
            <FormItem className="asm" style={asm(-90, 0, -4, 0.28)}>
              <FormLabel>Full name</FormLabel>
              <FormControl><Input autoComplete="name" className={field} {...f} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field: f }) => (
            <FormItem className="asm" style={asm(90, 10, 4, 0.32)}>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" autoComplete="email" autoCapitalize="none" className={field} {...f} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="password" render={({ field: f }) => (
            <FormItem className="asm" style={asm(-90, 30, -6, 0.36)}>
              <FormLabel>Password</FormLabel>
              <FormControl><PasswordInput autoComplete="new-password" {...f} /></FormControl>
              <FormDescription>At least 10 characters, with a letter and a number.</FormDescription>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="confirm" render={({ field: f }) => (
            <FormItem className="asm" style={asm(90, 30, 6, 0.4)}>
              <FormLabel>Confirm password</FormLabel>
              <FormControl><PasswordInput autoComplete="new-password" {...f} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="consent" render={({ field: f }) => (
            <FormItem className="asm" style={asm(0, 40, 0, 0.44)}>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={f.value} onChange={(e) => f.onChange(e.target.checked)} onBlur={f.onBlur} name={f.name}
                  className="mt-0.5 size-5 shrink-0 accent-[#d6aa28]" />
                <span>I agree that COSISS keeps my details to run my membership, as set out in the society&apos;s privacy notice.</span>
              </label>
              <FormMessage />
            </FormItem>
          )} />
          <Button type="submit" variant="gold" size="lg" className="asm w-full" style={asm(0, 70, 0, 0.48)} disabled={pending}>
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <UserPlus className="size-5" aria-hidden="true" />}
            {pending ? "Creating your account…" : "Create account"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
