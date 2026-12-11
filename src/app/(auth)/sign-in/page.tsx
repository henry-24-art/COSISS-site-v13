import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "../../../components/auth/sign-in-form";
import { LogoMark } from "../../../components/shared/logo-mark";

export const metadata: Metadata = { title: "Sign in | COSISS" };

export default function SignInPage() {
  return (
    <div className="text-center">
      <div className="asm mx-auto w-fit" style={{ "--x": "0px", "--y": "-30px", "--r": "0deg", "--d": "0s" } as React.CSSProperties}>
        <LogoMark size={72} />
      </div>
      <h1 className="display asm mt-4 text-5xl" style={{ "--x": "60px", "--y": "-10px", "--r": "3deg", "--d": "0.08s" } as React.CSSProperties}>Sign in</h1>
      <p className="asm mt-2 text-muted-foreground" style={{ "--x": "-60px", "--y": "10px", "--r": "-2deg", "--d": "0.16s" } as React.CSSProperties}>Use your MUBAS registration number, username or email.</p>
      <div className="mt-7 text-left">
        <Suspense fallback={<div className="h-64" aria-busy="true" />}>
          <SignInForm />
        </Suspense>
      </div>
    </div>
  );
}
