import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "../../../../components/auth/sign-up-form";
import { AuthHeader, AuthSwitch } from "../../../../components/auth/auth-header";

export const metadata: Metadata = { title: "Join as an associate member | COSISS" };

export default function AssociateSignUpPage() {
  return (
    <>
      <AuthHeader title="Associate membership">
        <p className="text-sm text-muted-foreground">For alumni, staff, partners and students from other institutions.</p>
      </AuthHeader>
      <div className="mt-7"><SignUpForm kind="associate" /></div>
      <AuthSwitch>Already have an account? <Link href="/sign-in" className="font-semibold text-primary hover:underline">Sign in</Link></AuthSwitch>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        At MUBAS? <Link href="/sign-up" className="font-semibold text-primary hover:underline">Join with your registration number</Link>
      </p>
    </>
  );
}
