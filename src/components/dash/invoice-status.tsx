import { Pill } from "./ui";
export function InvoiceStatus({ s }: { s: string }) {
  return s === "paid" ? <Pill tone="green">Paid</Pill> : s === "overdue" ? <Pill tone="red">Overdue</Pill> : s === "void" ? <Pill>Void</Pill> : <Pill tone="amber">Issued</Pill>;
}
