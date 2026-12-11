import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "../../../components/auth/reset-form";
import { AuthHeader, AuthSwitch } from "../../../components/auth/auth-header";

export const metadata: Metadata = { title: "Reset password | COSISS" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader title="Reset password" />
      <div className="mt-7"><ResetForm /></div>
      <AuthSwitch>Remembered it? <Link href="/sign-in" className="font-semibold text-primary hover:underline">Back to sign in</Link></AuthSwitch>
    </>
  );
}
