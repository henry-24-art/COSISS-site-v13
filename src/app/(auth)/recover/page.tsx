import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthHeader, AuthSwitch } from "../../../components/auth/auth-header";
import { RecoverForm } from "../../../components/auth/recover-form";
import { recoveryOn } from "../../../lib/auth/setup";

export const metadata: Metadata = { title: "Admin account recovery | COSISS", robots: { index: false } };

/** For a super admin who can't sign in. Works only while ADMIN_RECOVERY_CODE is set (docs/deploy-vercel.md). */
export default function RecoverPage() {
  return (
    <>
      <AuthHeader title="Admin account recovery">
        <p className="text-sm">Set a new password for a super admin account. You need the recovery code from the site&apos;s settings.</p>
      </AuthHeader>
      <div className="mt-7">
        <Suspense fallback={<div className="h-96" aria-busy="true" />}><Body /></Suspense>
      </div>
      <AuthSwitch>Remembered it? <Link href="/sign-in" className="font-semibold text-primary hover:underline">Sign in</Link></AuthSwitch>
    </>
  );
}

async function Body() {
  await connection();
  if (!recoveryOn()) return (
    <p className="text-sm text-muted-foreground">
      Account recovery is switched off. To use it, add a setting called <code className="font-semibold text-foreground">ADMIN_RECOVERY_CODE</code> (at
      least 12 characters) to the site, restart or redeploy it, and come back to this page. Remove the setting again afterwards.
    </p>
  );
  return <RecoverForm />;
}
