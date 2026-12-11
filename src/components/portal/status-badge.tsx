import { AlertTriangle, BadgeCheck, Clock, GraduationCap, Hourglass, MinusCircle, XCircle } from "lucide-react";
import type { MembershipState } from "../../lib/auth/sample-data";

const MAP: Record<MembershipState, { label: string; cls: string; Icon: typeof BadgeCheck }> = {
  active: { label: "Active", cls: "text-emerald-800", Icon: BadgeCheck },
  renewal_due: { label: "Renewal due", cls: "text-[#8a6500]", Icon: Clock },
  grace: { label: "Grace period", cls: "text-[#8a6500]", Icon: Hourglass },
  lapsed: { label: "Lapsed", cls: "text-red-800", Icon: XCircle },
  pending: { label: "Pending payment", cls: "text-[#8a6500]", Icon: AlertTriangle },
  alumni: { label: "Alumni", cls: "text-primary", Icon: GraduationCap },
  none: { label: "Not a member", cls: "text-muted-foreground", Icon: MinusCircle },
};

/** Status is always icon + text, never colour alone (UX accessibility rule). */
export function StatusBadge({ state }: { state: MembershipState }) {
  const { label, cls, Icon } = MAP[state];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-bold ${cls}`}>
      <Icon className="size-3.5" aria-hidden="true" /> {label}
    </span>
  );
}
