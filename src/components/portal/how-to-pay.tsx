import { mwk } from "../../lib/format";

/** Online payment (PayChangu) is not connected yet, so the portal says plainly how to pay today.
 *  The Treasurer records the payment in the admin console and the membership activates straight away. */
export function HowToPay({ invoice, amount }: { invoice: string; amount: number }) {
  return (
    <div className="border-l-[3px] border-accent pl-4 text-sm">
      <p className="font-semibold">How to pay {mwk(amount)}</p>
      <p className="mt-1 max-w-prose text-muted-foreground">
        Online payment opens soon. For now, pay the COSISS Treasurer and quote <strong className="text-foreground">{invoice}</strong>.
        Your account updates as soon as they record it, and your receipt appears under Invoices.
      </p>
    </div>
  );
}
