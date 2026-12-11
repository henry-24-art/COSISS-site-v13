import { LogoMark } from "../shared/logo-mark";
import { QrCode } from "./qr-code";
import { day } from "../../lib/format";

/** Digital membership card (MEM-05 / DOC-01 layout, card ratio 85.6 x 54 mm): white stock, gold edge, blue type.
 *  The QR code holds the member number, so staff can check it at the door. Shown muted when not active. */
export async function MembershipCard({ name, regNo, number, programme, validUntil, active }: {
  name: string; regNo?: string; number?: string; programme: string; validUntil?: string; active: boolean;
}) {
  return (
    <div className={`member-card relative aspect-[85.6/54] w-full max-w-md overflow-hidden rounded-xl border bg-background p-5 ${active ? "" : "opacity-60 grayscale"}`}>
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
      <div className="relative flex h-full flex-col justify-between pl-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <LogoMark size={32} />
            <div className="leading-tight"><p className="font-display text-base font-extrabold">COSISS</p><p className="text-xs text-muted-foreground">{active ? "Member card" : "Member card, not active"}</p></div>
          </div>
          {active && number && <QrCode value={`COSISS:${number}`} size={64} label={`QR code for member number ${number}`} />}
        </div>
        <div>
          <p className="font-display text-xl font-extrabold leading-tight text-primary sm:text-2xl">{name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{programme || "Programme not set yet"}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-2 text-xs">
            <div><dt className="text-muted-foreground">Member no.</dt><dd className="font-semibold tabular-nums">{number ?? "Not yet"}</dd></div>
            <div><dt className="text-muted-foreground">Reg. no.</dt><dd className="font-semibold">{regNo ?? "None"}</dd></div>
            <div><dt className="text-muted-foreground">Valid until</dt><dd className="font-semibold">{validUntil ? day(validUntil) : "Not active"}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}
