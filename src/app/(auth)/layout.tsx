import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FloatingSymbols } from "../../components/auth/floating-symbols";

/** Auth screens: one centred page on a white-and-gold background, with maths and code symbols drifting behind it. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-bg relative min-h-svh overflow-hidden">
      <FloatingSymbols className="text-[#b8891a]" seed={11} count={14} />
      <div className="relative z-10 flex min-h-svh flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/home" className="inline-flex items-center gap-2 rounded-md py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to the website
          </Link>
        </div>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="auth-card rounded-3xl border border-[#e9d9a8] bg-white p-6 shadow-[0_24px_60px_-28px_rgba(184,137,26,.5)] sm:p-9">{children}</div>
        </main>
      </div>
    </div>
  );
}
