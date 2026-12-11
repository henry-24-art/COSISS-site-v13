import { LogoMark } from "../shared/logo-mark";
import { PseudoQr } from "./pseudo-qr";
import { day } from "../../lib/format";

/** Digital membership card (MEM-05 / DOC-01 layout, card ratio 85.6 x 54 mm). Shown faded when not active. */
export function MembershipCard({ name, regNo, number, programme, validUntil, active }: {
  name: string; regNo?: string; number?: string; programme: string; validUntil?: string; active: boolean;
}) {
  return (
    <div className={`member-card relative aspect-[85.6/54] w-full max-w-md overflow-hidden rounded-2xl p-5 text-white shadow-[0_24px_50px_-24px_rgb(11_29_69/.7)] ${active ? "" : "grayscale-[.6] opacity-70"}`}>
      <div aria-hidden="true" className="absolute -right-16 -top-20 size-64 rounded-full bg-[radial-gradient(closest-side,rgb(214_170_40/.45),transparent)]" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2"><LogoMark size={34} /><div className="leading-tight"><p className="text-sm font-black tracking-[0.16em]">COSISS</p><p className="text-[10px] text-white/70">Member card {active ? "" : "(inactive)"}</p></div></div>
          <div className="rounded-lg bg-white p-1"><PseudoQr value={number ?? name} size={62} /></div>
        </div>
        <div>
          <p className="font-display text-xl font-extrabold leading-tight sm:text-2xl">{name}</p>
          <p className="mt-0.5 truncate text-xs text-white/75">{programme || "Programme not set"}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
            <div><dt className="text-white/60">Member no.</dt><dd className="font-mono font-medium">{number ?? "Pending"}</dd></div>
            <div><dt className="text-white/60">Reg. no.</dt><dd className="font-mono font-medium">{regNo ?? "None"}</dd></div>
            <div><dt className="text-white/60">Valid until</dt><dd className="font-medium">{validUntil ? day(validUntil) : "Not active"}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}
