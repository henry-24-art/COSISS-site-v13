import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CharText } from "../motion/char-text";
import { toDate } from "../../lib/format";

/** DASHBOARD BUILDING BLOCKS shared by the member portal and the admin console, so both read as one product.
 *  Server components; colours come from the tokens in globals.css. */

export function PageHeader({ title, description, actions, crumbs }: {
  /** kept so older call sites compile; no longer drawn (no eyebrow above every heading) */
  eyebrow?: string; title: string; description?: string; actions?: React.ReactNode; crumbs?: { href: string; label: string }[];
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-foreground/85 pb-6">
      <div className="min-w-0">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-3">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              {crumbs.map((c) => (
                <li key={c.href} className="flex items-center gap-1"><Link href={c.href} className="hover:text-primary hover:underline">{c.label}</Link><ChevronRight className="size-3.5" aria-hidden="true" /></li>
              ))}
            </ol>
          </nav>
        )}
        <CharText as="h1" text={title} className="display text-[clamp(2.1rem,4.6vw,3.25rem)] leading-[1.02]" />
        {description && <p className="mt-3 max-w-2xl text-[0.97rem] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** A figure in a ledger row: a rule on top, the number large, no tinted box. "gold" marks the one figure that needs action. */
const RULE = { default: "border-foreground/80", gold: "border-accent", blue: "border-primary", green: "border-foreground/80", red: "border-destructive" } as const;

export function StatCard({ label, value, hint, tone = "default", href }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; tone?: keyof typeof RULE; href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-display text-[2rem] font-extrabold leading-none tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-sm text-muted-foreground">{hint}</p>}
    </>
  );
  const cls = `block border-t-2 pt-3 ${RULE[tone]}`;
  return href ? <Link href={href} className={`${cls} group transition-colors hover:border-primary [&>p:nth-child(2)]:group-hover:text-primary`}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** A titled section: hairline on top, heading on the left, one quiet link on the right. No box, no icon. */
export function Panel({ title, action, children, className = "", id }: {
  title: string; icon?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; id?: string;
}) {
  const hid = id ?? `p-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={hid} className={`min-w-0 border-t border-border pt-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={hid} className="font-display text-xl font-extrabold tracking-tight">{title}</h2>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">{children}</Link>;
}

/** Horizontal bars with the numbers written out (never colour alone). */
export function BarList({ items, format = (n: number) => n.toLocaleString("en-GB"), label }: {
  items: { label: string; value: number; color?: string }[]; format?: (n: number) => string; label: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.every((i) => i.value === 0)) return <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>;
  return (
    <ul aria-label={label} className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm"><span className="font-medium">{i.label}</span><span className="font-semibold tabular-nums">{format(i.value)}</span></div>
          <div className="mt-1.5 h-1.5 overflow-hidden bg-surface" aria-hidden="true">
            <div className="dash-bar h-full" style={{ width: `${(i.value / max) * 100}%`, background: i.color ?? "var(--primary)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Simple column chart (SVG) with a table for screen readers. Enough until the shadcn chart components arrive (FIN-03, P2). */
export function ColumnChart({ data, format = (n: number) => n.toLocaleString("en-GB"), caption, height = 180 }: {
  data: { label: string; value: number; highlight?: boolean }[]; format?: (n: number) => string; caption: string; height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / data.length;
  if (data.every((d) => d.value === 0)) return <p className="text-sm text-muted-foreground">Nothing recorded in this period yet.</p>;
  return (
    <figure>
      <div className="relative" style={{ height }} aria-hidden="true">
        <div className="absolute inset-0 flex items-end gap-[3%]">
          {data.map((d) => (
            <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end" style={{ maxWidth: `${w}%` }}>
              <span className="mb-1 text-center text-[11px] font-semibold tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">{format(d.value)}</span>
              <div className={`dash-col ${d.highlight ? "bg-accent" : "bg-primary"}`} style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-[3%] text-center text-[11px] text-muted-foreground" aria-hidden="true">
        {data.map((d) => <span key={d.label} className="flex-1 truncate">{d.label}</span>)}
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <table className="sr-only"><caption>{caption}</caption><tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{format(d.value)}</td></tr>)}</tbody></table>
    </figure>
  );
}

/** URL-addressable tabs (UX-04, TRD 22.1): plain links, so a tab can be bookmarked and survives a refresh. */
export function Tabs({ base, current, tabs }: { base: string; current: string; tabs: { id: string; label: string; count?: number }[] }) {
  return (
    <nav aria-label="Sections" className="flex gap-1 overflow-x-auto border-b">
      {tabs.map((t) => {
        const on = t.id === current;
        return (
          <Link key={t.id} href={`${base}?tab=${t.id}`} aria-current={on ? "page" : undefined} scroll={false}
            className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold ${on ? "border-accent text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t.label}{t.count !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{t.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function EmptyState({ title, children, action }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="py-6">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Table shell for both areas: ruled top and bottom, no card around it. */
export function DataTable({ caption, head, children, minWidth = 680, empty }: { caption: string; head: string[]; children: React.ReactNode; minWidth?: number; empty?: React.ReactNode }) {
  return (
    <div className="relative overflow-x-auto border-b">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-foreground/80 text-xs font-semibold text-muted-foreground"><tr>{head.map((h) => <th key={h} scope="col" className="px-3 pb-2.5 pt-1 first:pl-0">{h}</th>)}</tr></thead>
        <tbody className="divide-y [&_td:first-child]:pl-0">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

/** Status as a coloured dot and a word: readable without the colour, quieter than a filled badge. */
export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "amber" | "red" | "blue" | "gold" }) {
  const dot = { slate: "bg-slate-400", green: "bg-emerald-600", amber: "bg-amber-500", red: "bg-red-600", blue: "bg-primary", gold: "bg-accent" }[tone];
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-foreground/85"><span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />{children}</span>;
}

export const btn = {
  gold: "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-bold text-accent-foreground transition-colors hover:bg-[#c3961f] disabled:cursor-not-allowed disabled:opacity-50",
  dark: "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-[#284d91] disabled:cursor-not-allowed disabled:opacity-50",
  outline: "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-foreground/25 bg-background px-4 text-sm font-bold transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50",
  danger: "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-destructive px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
};

export function DateTile({ date }: { date: string }) {
  const d = toDate(date);
  return (
    <div className="w-11 shrink-0 text-center leading-none" aria-hidden="true">
      <span className="block text-xs font-bold text-primary">{d.toLocaleDateString("en-GB", { month: "short", timeZone: "Africa/Blantyre" })}</span>
      <span className="mt-0.5 block font-display text-2xl font-extrabold">{d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Blantyre" })}</span>
    </div>
  );
}

export function PayStatus({ s }: { s: string }) {
  return s === "successful" ? <Pill tone="green">Paid</Pill> : s === "pending" ? <Pill tone="amber">Pending</Pill> : s === "refunded" ? <Pill tone="blue">Refunded</Pill> : s === "needs_review" ? <Pill tone="gold">Needs review</Pill> : <Pill tone="red">Failed</Pill>;
}
