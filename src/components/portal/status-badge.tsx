import { AlertTriangle, BadgeCheck, Clock, GraduationCap, Hourglass, MinusCircle, XCircle } from "lucide-react";
import type { MembershipState } from "../../lib/auth/sample-data";

const MAP: Record<MembershipState, { label: string; cls: string; Icon: typeof BadgeCheck }> = {
  active: { label: "Active", cls: "bg-emerald-50 text-emerald-800 border-emerald-200", Icon: BadgeCheck },
  renewal_due: { label: "Renewal due", cls: "bg-amber-50 text-amber-900 border-amber-200", Icon: Clock },
  grace: { label: "Grace period", cls: "bg-orange-50 text-orange-900 border-orange-200", Icon: Hourglass },
  lapsed: { label: "Lapsed", cls: "bg-red-50 text-red-800 border-red-200", Icon: XCircle },
  pending: { label: "Pending payment", cls: "bg-amber-50 text-amber-900 border-amber-200", Icon: AlertTriangle },
  alumni: { label: "Alumni", cls: "bg-blue-50 text-blue-800 border-blue-200", Icon: GraduationCap },
  none: { label: "Not a member", cls: "bg-slate-100 text-slate-700 border-slate-200", Icon: MinusCircle },
};

/** Status is always icon + text, never colour alone (UX accessibility rule). */
export function StatusBadge({ state }: { state: MembershipState }) {
  const { label, cls, Icon } = MAP[state];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${cls}`}>
      <Icon className="size-3.5" aria-hidden="true" /> {label}
    </span>
  );
}
