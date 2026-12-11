import { AlertTriangle, CheckCircle2, Info, Lock } from "lucide-react";

/** Inline feedback after an action (UX-06), and the "pay to unlock" banner (REN-05). Icon + text, never colour alone. */
export function Notice({ tone = "info", title, children, action }: { tone?: "success" | "info" | "warning" | "lock"; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  const s = {
    success: { c: "border-emerald-600", I: CheckCircle2, ic: "text-emerald-700", role: "status" },
    info: { c: "border-primary", I: Info, ic: "text-primary", role: "status" },
    warning: { c: "border-accent bg-[#fffbf0]", I: AlertTriangle, ic: "text-[#8a6500]", role: "alert" },
    lock: { c: "border-accent bg-[#fffbf0]", I: Lock, ic: "text-[#8a6500]", role: "alert" },
  }[tone];
  return (
    <div role={s.role} className={`flex flex-col gap-3 border-l-[3px] py-3 pl-4 pr-3 sm:flex-row sm:items-center sm:justify-between sm:pr-4 ${s.c}`}>
      <div className="flex items-start gap-3">
        <s.I className={`mt-0.5 size-5 shrink-0 ${s.ic}`} aria-hidden="true" />
        <div><p className="font-bold">{title}</p>{children && <div className="mt-0.5 text-sm text-foreground/80">{children}</div>}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
