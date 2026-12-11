import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountFrame } from "../../components/portal/account-frame";
import { PageSkeleton } from "../../components/portal/skeleton";

export const metadata: Metadata = { title: "My account | COSISS", robots: { index: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-10"><PageSkeleton /></div>}>
      <AccountFrame>{children}</AccountFrame>
    </Suspense>
  );
}
