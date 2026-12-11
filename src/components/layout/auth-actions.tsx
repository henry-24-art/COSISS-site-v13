import Link from "next/link";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { getCurrentUser } from "../../lib/auth/dal";
import { signOut } from "../../app/(auth)/actions";
import { portalName } from "../../lib/auth/permissions";
import { Button } from "../ui/button";

export function SignInLink({ mobile = false }: { mobile?: boolean }) {
  return mobile
    ? <Link href="/sign-in" className="block border-b py-4 font-sans text-3xl font-extrabold tracking-tight">Sign in</Link>
    : <Link href="/sign-in" className="hidden rounded-full px-3 py-2 text-sm font-bold text-foreground/80 hover:text-foreground md:inline-block">Sign in</Link>;
}

/** The main call to action for visitors. Signed-in people don't see it: they already have an account. */
export function JoinLink() {
  return (
    <Button asChild variant="gold" className="cosiss-join-btn cosiss-btn-motion h-11 rounded-full px-6 font-sans text-sm font-bold">
      <Link href="/sign-up">Join COSISS</Link>
    </Button>
  );
}

/** What visitors see before the session is known, and when signed out. */
export function SignedOutActions() {
  return <><SignInLink /><JoinLink /></>;
}

/** Shows Sign in, or Account/Admin + Sign out when there is a valid session. Reads cookies, so it sits inside Suspense. */
export async function AuthActions({ mobile = false }: { mobile?: boolean }) {
  const user = await getCurrentUser();
  if (!user) return mobile ? <SignInLink mobile /> : <SignedOutActions />;
  const admin = user.permissions.includes("admin.access");
  if (mobile) {
    return (
      <>
        <Link href="/account" className="block border-b py-4 font-sans text-3xl font-extrabold tracking-tight">My account</Link>
        {admin && <Link href="/admin" className="block border-b py-4 font-sans text-3xl font-extrabold tracking-tight">{portalName(user.roles)}</Link>}
        <form action={signOut}><button className="block w-full border-b py-4 text-left font-sans text-3xl font-extrabold tracking-tight">Sign out</button></form>
      </>
    );
  }
  return (
    <div className="hidden items-center gap-1 md:flex">
      <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-foreground/80 hover:text-foreground"><UserRound className="size-4" aria-hidden="true" /> Account</Link>
      {admin && <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-foreground/80 hover:text-foreground"><ShieldCheck className="size-4" aria-hidden="true" /> {portalName(user.roles)}</Link>}
      <form action={signOut}><button className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-foreground/80 hover:text-foreground"><LogOut className="size-4" aria-hidden="true" /> Sign out</button></form>
    </div>
  );
}
