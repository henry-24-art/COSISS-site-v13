import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "../../lib/auth/dal";
import { draftSite } from "../../lib/site/public";
import { menuLinks, themeCss } from "../../lib/site/schema";
import { Navbar } from "../../components/layout/navbar";
import { SignedOutActions, SignInLink } from "../../components/layout/auth-actions";
import { HomePages } from "../../components/site/home-pages";
import { PreviewBridge } from "../../components/site/preview-bridge";

/** The website builder's canvas: the home site exactly as visitors will see it, built from the DRAFT. Only people who
 *  may edit the website can open it. The builder shows it in a frame and talks to it through PreviewBridge. */
export const instant = false;
export const metadata: Metadata = { title: "Preview | COSISS", robots: { index: false, follow: false } };

export default function SitePreviewPage() {
  return (
    <Suspense fallback={<div className="grid min-h-svh place-items-center text-sm text-muted-foreground">Loading the draft…</div>}>
      <DraftSite />
    </Suspense>
  );
}

async function DraftSite() {
  await requireAdmin("/site-preview", "content.edit");
  const site = await draftSite();
  const css = themeCss(site.doc.theme);
  return (
    <>
      {/* Plain style tag (not hoisted) so a theme change in the builder shows on the next refresh. */}
      <style>{css}</style>
      <Navbar links={menuLinks(site.doc, "/site-preview")} home="/site-preview" desktopAuth={<SignedOutActions />} mobileAuth={<SignInLink mobile />} />
      <main id="main"><HomePages site={site} base="/site-preview" /></main>
      <PreviewBridge />
    </>
  );
}
