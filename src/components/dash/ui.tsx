import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CharText } from "../motion/char-text";

/** DASHBOARD BUILDING BLOCKS shared by the member portal and the admin console, so both read as one product.
 *  Server components; colours come from the tokens in globals.css. */

export function PageHeader({ eyebrow, title, description, actions, crumbs }: {
  eyebrow?: string; title: string; description?: string; actions?: React.ReactNode; crumbs?: { href: string; label: string }[];
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              {crumbs.map((c) => (
                <li key={c.href} className="flex items-center gap-1"><Link href={c.href} className="hover:text-foreground hover:underline">{c.label}</Link><ChevronRight className="size-3.5" aria-hidden="true" /></li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && <p className="text-sm font-semibold text-primary">{eyebrow}</p>}
        <CharText as="h1" text={title} className="display mt-1 text-[clamp(2rem,4.5vw,3rem)]" />
        {description && <CharText as="p" effect="telegram" text={description} className="mt-2 block max-w-2xl text-muted-foreground" delay={0.35} />}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

const TONES = {
  default: "bg-card",
  gold: "bg-[#fff8e1] border-[#ecd48a]",
  blue: "bg-[#eef3fc] border-[#c9d8f3]",
  green: "bg-emerald-50 border-emerald-200",
  red: "bg-red-50 border-red-200",
} as const;

export function StatCard({ label, value, hint, icon, tone = "default", href }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; tone?: keyof typeof TONES; href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2 text-sm font-semibold text-muted-foreground">{label}{icon}</div>
      <p className="mt-2 font-display text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </>
  );
  const cls = `block rounded-2xl border p-5 ${TONES[tone]}`;
  return href ? <Link href={href} className={`${cls} cosiss-card-link hover:border-primary/40`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Panel({ title, icon, action, children, className = "", id }: {
  title: string; icon?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; id?: string;
}) {
  const hid = id ?? `p-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={hid} className={`rounded-2xl border bg-card p-5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={hid} className="flex items-center gap-2 font-bold">{icon}{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{children}<ChevronRight className="size-4" aria-hidden="true" /></Link>;
}

/** Horizontal bars with the numbers written out (never colour alone). */
export function BarList({ items, format = (n: number) => n.toLocaleString("en-GB"), label }: {
  items: { label: string; value: number; color?: string }[]; format?: (n: number) => string; label: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul aria-label={label} className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm"><span className="font-medium">{i.label}</span><span className="font-semibold tabular-nums">{format(i.value)}</span></div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface" aria-hidden="true">
            <div className="dash-bar h-full rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: i.color ?? "var(--primary)" }} />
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
  return (
    <figure>
      <div className="relative" style={{ height }} aria-hidden="true">
        <div className="absolute inset-0 flex items-end gap-[3%]">
          {data.map((d) => (
            <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end" style={{ maxWidth: `${w}%` }}>
              <span className="mb-1 text-center text-[11px] font-semibold tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">{format(d.value)}</span>
              <div className={`dash-col rounded-t-md ${d.highlight ? "bg-accent" : "bg-primary/80"}`} style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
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
            className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold ${on ? "border-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t.label}{t.count !== undefined && <span className="rounded-full bg-surface px-2 py-0.5 text-xs tabular-nums">{t.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function EmptyState({ icon, title, children }: { icon?: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed px-6 py-10 text-center">
      {icon && <div className="text-muted-foreground">{icon}</div>}
      <p className="mt-2 font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

/** Table shell with the styles both areas use. */
export function DataTable({ caption, head, children, minWidth = 680, empty }: { caption: string; head: string[]; children: React.ReactNode; minWidth?: number; empty?: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b bg-surface text-xs font-semibold text-muted-foreground"><tr>{head.map((h) => <th key={h} scope="col" className="p-3">{h}</th>)}</tr></thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "amber" | "red" | "blue" | "gold" }) {
  const c = { slate: "bg-slate-100 text-slate-700 border-slate-200", green: "bg-emerald-50 text-emerald-800 border-emerald-200", amber: "bg-amber-50 text-amber-900 border-amber-200", red: "bg-red-50 text-red-800 border-red-200", blue: "bg-blue-50 text-blue-800 border-blue-200", gold: "bg-[#fff4d1] text-[#6b4e00] border-[#ecd48a]" }[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold ${c}`}>{children}</span>;
}

export const btn = {
  gold: "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-accent bg-accent px-4 text-sm font-bold text-accent-foreground hover:bg-accent/90 disabled:opacity-50",
  dark: "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-bold text-background hover:opacity-90 disabled:opacity-50",
  outline: "inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-card px-4 text-sm font-bold hover:bg-surface disabled:opacity-50",
  danger: "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-destructive px-4 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50",
};

export function DateTile({ date }: { date: string }) {
  const d = new Date(date);
  return (
    <div className="grid w-12 shrink-0 place-items-center rounded-lg border bg-surface py-1 text-center leading-tight" aria-hidden="true">
      <span className="text-[10px] font-bold uppercase text-primary">{d.toLocaleDateString("en-GB", { month: "short", timeZone: "Africa/Blantyre" })}</span>
      <span className="font-display text-lg font-extrabold">{d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Blantyre" })}</span>
    </div>
  );
}

export function PayStatus({ s }: { s: string }) {
  return s === "successful" ? <Pill tone="green">Paid</Pill> : s === "pending" ? <Pill tone="amber">Pending</Pill> : s === "refunded" ? <Pill tone="blue">Refunded</Pill> : s === "needs_review" ? <Pill tone="gold">Needs review</Pill> : <Pill tone="red">Failed</Pill>;
}
