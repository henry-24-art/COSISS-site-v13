import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthHeader, AuthSwitch } from "../../../components/auth/auth-header";
import { SetupForm } from "../../../components/auth/setup-form";
import { announceSetupCode, needsSetup } from "../../../lib/auth/setup";
import { syncFromRemote } from "../../../lib/data/persist";

export const metadata: Metadata = { title: "Set up COSISS | COSISS", robots: { index: false } };

/** First run only: create the first super admin. Closed once one exists. */
export default function SetupPage() {
  return (
    <>
      <AuthHeader title="Set up COSISS">
        <p className="text-sm">Create the first admin account. You can give other people roles afterwards.</p>
      </AuthHeader>
      <div className="mt-7">
        <Suspense fallback={<div className="h-96" aria-busy="true" />}><Body /></Suspense>
      </div>
      <AuthSwitch>Already set up? <Link href="/sign-in" className="font-semibold text-primary hover:underline">Sign in</Link></AuthSwitch>
    </>
  );
}

async function Body() {
  await connection();
  await syncFromRemote();
  if (!needsSetup()) return <p className="text-center text-sm text-muted-foreground">Setup is done: an admin account already exists. Ask a super admin if you need a role.</p>;
  announceSetupCode();
  return <SetupForm />;
}
