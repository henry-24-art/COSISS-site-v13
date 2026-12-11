import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "../../../components/auth/sign-up-form";
import { AuthHeader, AuthSwitch } from "../../../components/auth/auth-header";

export const metadata: Metadata = { title: "Join COSISS | COSISS" };

const STEPS = ["Create account", "Finish profile", "Pay invoice"];

export default function SignUpPage() {
  return (
    <>
      <AuthHeader title="Join COSISS">
        <ol aria-label="How joining works" className="flex items-center justify-center gap-2 text-xs font-semibold">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className={`grid size-5 place-items-center rounded-full text-[11px] ${i === 0 ? "bg-accent text-accent-foreground" : "border border-[#e2cf94] text-muted-foreground"}`}>{i + 1}</span>
              <span className={i === 0 ? "text-foreground" : ""}>{s}</span>
              {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px w-3 bg-[#e2cf94]" />}
            </li>
          ))}
        </ol>
      </AuthHeader>
      <div className="mt-7"><SignUpForm kind="student" /></div>
      <AuthSwitch>Already have an account? <Link href="/sign-in" className="font-semibold text-primary hover:underline">Sign in</Link></AuthSwitch>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Not a MUBAS student? <Link href="/sign-up/associate" className="font-semibold text-primary hover:underline">Join as an associate member</Link>
      </p>
    </>
  );
}
