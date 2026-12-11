import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "../../../components/auth/sign-in-form";
import { AuthHeader, AuthSwitch } from "../../../components/auth/auth-header";
import { SetupHint } from "../../../components/auth/setup-hint";

export const metadata: Metadata = { title: "Sign in | COSISS" };

export default function SignInPage() {
  return (
    <>
      <AuthHeader title="Sign in" />
      <div className="mt-7">
        <Suspense fallback={<div className="h-64" aria-busy="true" />}>
          <SignInForm />
        </Suspense>
      </div>
      <Suspense fallback={null}><SetupHint /></Suspense>
      <AuthSwitch>New to COSISS? <Link href="/sign-up" className="font-semibold text-primary hover:underline">Create an account</Link></AuthSwitch>
    </>
  );
}
