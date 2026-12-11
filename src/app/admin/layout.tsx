import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminFrame } from "../../components/admin/admin-frame";
import { PageSkeleton } from "../../components/portal/skeleton";

export const metadata: Metadata = { title: "Admin | COSISS", robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8"><PageSkeleton /></div>}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}
