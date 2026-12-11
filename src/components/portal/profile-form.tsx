"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { profileSchema, type ProfileValues } from "../../lib/auth/schemas";
import { saveProfile } from "../../app/account/actions";

const select = "h-12 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const PROGRAMMES = ["BSc Information Systems", "BSc Information Systems (ODL)", "BSc Computer Science", "BSc Information Technology", "BSc Accounting and IT", "Other"];

/** Complete or edit my profile (AUTH-04, AUTH-09). Same form controls as the auth pages. */
export function ProfileForm({ initial, applyAfter }: { initial: ProfileValues; applyAfter: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: initial });
  const status = form.watch("studentStatus");

  const onSubmit = (v: ProfileValues) => start(async () => {
    setSaved(false);
    const r = await saveProfile(v);
    if (r.status === "error") { form.setError((r.field as keyof ProfileValues) ?? "name", { message: r.message }); return; }
    setSaved(true);
    router.refresh();
    if (applyAfter) router.push("/account");
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem className="sm:col-span-2"><FormLabel>Full name</FormLabel><FormControl><Input autoComplete="name" className="h-12 text-base" {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="phone" render={({ field }) => (
          <FormItem><FormLabel>Phone number</FormLabel><FormControl><Input type="tel" autoComplete="tel" placeholder="+265 999 123 456" className="h-12 text-base" {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="studentStatus" render={({ field }) => (
          <FormItem><FormLabel>Status</FormLabel><FormControl><select className={select} {...field}><option value="student">Current MUBAS student</option><option value="non_student">Not a student (alumnus, partner)</option></select></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="programme" render={({ field }) => (
          <FormItem><FormLabel>Programme</FormLabel><FormControl><select className={select} {...field}><option value="" disabled>Choose one</option>{PROGRAMMES.map((p) => <option key={p}>{p}</option>)}</select></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="department" render={({ field }) => (
          <FormItem><FormLabel>Department</FormLabel><FormControl><Input className="h-12 text-base" {...field} /></FormControl><FormMessage /></FormItem>)} />
        {status === "student" && (
          <FormField control={form.control} name="yearOfStudy" render={({ field }) => (
            <FormItem><FormLabel>Year of study</FormLabel><FormControl><select className={select} {...field} value={field.value ?? ""}><option value="" disabled>Choose one</option>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={String(y)}>Year {y}</option>)}</select></FormControl><FormMessage /></FormItem>)} />
        )}
        <FormField control={form.control} name="academicYear" render={({ field }) => (
          <FormItem><FormLabel>Academic year</FormLabel><FormControl><select className={select} {...field}><option value="" disabled>Choose one</option><option>2026/27</option><option>2027/28</option></select></FormControl><FormMessage /></FormItem>)} />
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <button type="submit" disabled={pending} className="inline-flex h-12 items-center gap-2 rounded-md border border-accent bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90 disabled:opacity-60">
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Save className="size-5" aria-hidden="true" />} {pending ? "Saving…" : "Save profile"}
          </button>
          <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">{saved && <><CheckCircle2 className="size-4" aria-hidden="true" /> Saved</>}</p>
        </div>
      </form>
    </Form>
  );
}
