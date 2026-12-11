import { Suspense } from "react";
import { Navbar } from "../../components/layout/navbar";
import { AuthActions, SignInLink, SignedOutActions } from "../../components/layout/auth-actions";

/** No footer here: the Contact page carries it, so the other pages end where their own content ends.
 *  The sign-in state reads the session cookie, so it streams in inside Suspense and never blocks the page. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar
        desktopAuth={<Suspense fallback={<SignedOutActions />}><AuthActions /></Suspense>}
        mobileAuth={<Suspense fallback={<SignInLink mobile />}><AuthActions mobile /></Suspense>}
      />
      <main id="main">{children}</main>
    </>
  );
}
