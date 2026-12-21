import { Suspense } from "react";
import { Navbar } from "../../components/layout/navbar";
import { AuthActions, SignInLink, SignedOutActions } from "../../components/layout/auth-actions";
import { publishedSite } from "../../lib/site/public";
import { menuLinks, themeCss } from "../../lib/site/schema";

/** No footer here: the Contact page carries it, so the other pages end where their own content ends.
 *  The sign-in state reads the session cookie, so it streams in inside Suspense and never blocks the page.
 *  The menu and colour theme come from the website builder's published version. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await publishedSite();
  const css = themeCss(site.doc.theme);
  return (
    <>
      {css && <style precedence="default" href="cosiss-theme">{css}</style>}
      <Navbar
        links={menuLinks(site.doc)}
        desktopAuth={<Suspense fallback={<SignedOutActions />}><AuthActions /></Suspense>}
        mobileAuth={<Suspense fallback={<SignInLink mobile />}><AuthActions mobile /></Suspense>}
      />
      <main id="main">{children}</main>
    </>
  );
}
