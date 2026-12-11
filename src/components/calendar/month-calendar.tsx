import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DATE_KINDS, type CalendarDay } from "../../lib/content/types";
import type { SampleEvent } from "../../lib/auth/sample-data";

/** Month view of events and key dates (EVT-01). A grid on wide screens, an agenda list on phones.
 *  Navigation is plain links (?m=YYYY-MM), so a month can be bookmarked. */

type Entry = { id: string; date: string; title: string; kind: "event" | CalendarDay["kind"]; href?: string; time?: string };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");

export function monthFrom(param: string | string[] | undefined, today: string) {
  return typeof param === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) ? param : today.slice(0, 7);
}

function shift(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

function expand(events: SampleEvent[], dates: CalendarDay[], eventHref: (e: SampleEvent) => string): Entry[] {
  const out: Entry[] = events.map((e) => ({ id: e.id, date: e.date.slice(0, 10), title: e.title, kind: "event" as const, href: eventHref(e), time: e.date.slice(11, 16) }));
  for (const d of dates) {
    const end = d.endDate && d.endDate > d.date ? d.endDate : d.date;
    for (let t = new Date(`${d.date}T00:00Z`); t.toISOString().slice(0, 10) <= end; t = new Date(t.getTime() + 86_400_000)) {
      out.push({ id: `${d.id}-${t.toISOString().slice(0, 10)}`, date: t.toISOString().slice(0, 10), title: d.title, kind: d.kind });
    }
  }
  return out.sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
}

const TONE: Record<Entry["kind"], string> = {
  event: "border-primary text-primary", exam: "border-destructive", holiday: "border-accent", academic: "border-foreground/60",
  meeting: "border-primary/50", deadline: "border-accent", other: "border-border",
};

export function MonthCalendar({ month, today, events, dates, base, eventHref }: {
  month: string; today: string; events: SampleEvent[]; dates: CalendarDay[]; base: string; eventHref: (e: SampleEvent) => string;
}) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const entries = expand(events, dates, eventHref).filter((e) => e.date.startsWith(month));
  const byDay = new Map<string, Entry[]>();
  for (const e of entries) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  // The list shows a multi-day date once, with its range, rather than once per day.
  const monthEnd = `${month}-${pad(days)}`;
  const agenda = [
    ...events.filter((e) => e.date.startsWith(month)).map((e) => ({ id: e.id, date: e.date.slice(0, 10), end: null as string | null, title: e.title, kind: "event" as Entry["kind"], href: eventHref(e) as string | undefined, time: e.date.slice(11, 16) })),
    ...dates.filter((d) => d.date <= monthEnd && (d.endDate ?? d.date) >= `${month}-01`).map((d) => ({ id: d.id, date: d.date, end: d.endDate && d.endDate !== d.date ? d.endDate : null, title: d.title, kind: d.kind as Entry["kind"], href: undefined, time: undefined })),
  ].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  const short = (iso: string) => new Date(`${iso}T00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: iso.startsWith(month) ? undefined : "short", timeZone: "UTC" });
  const label = first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => i - lead + 1);

  return (
    <section aria-label={`Calendar, ${label}`}>
      <div className="flex items-center justify-between gap-3 border-b border-foreground/80 pb-3">
        <h2 className="font-display text-2xl font-extrabold">{label}</h2>
        <div className="flex items-center gap-1">
          <Link href={`${base}?m=${shift(month, -1)}`} scroll={false} aria-label="Previous month" className="grid size-10 place-items-center rounded-md hover:bg-surface hover:text-primary"><ChevronLeft className="size-5" aria-hidden="true" /></Link>
          {month !== today.slice(0, 7) && <Link href={base} scroll={false} className="px-2 text-sm font-semibold text-primary hover:underline">This month</Link>}
          <Link href={`${base}?m=${shift(month, 1)}`} scroll={false} aria-label="Next month" className="grid size-10 place-items-center rounded-md hover:bg-surface hover:text-primary"><ChevronRight className="size-5" aria-hidden="true" /></Link>
        </div>
      </div>

      <div className="hidden md:block" aria-hidden="true">
        <div className="grid grid-cols-7 border-b text-xs font-semibold text-muted-foreground">
          {WEEKDAYS.map((d) => <div key={d} className="px-2 py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((n, i) => {
            const iso = n >= 1 && n <= days ? `${month}-${pad(n)}` : null;
            const list = iso ? byDay.get(iso) ?? [] : [];
            return (
              <div key={i} className={`min-h-28 border-b px-2 py-1.5 ${i % 7 !== 6 ? "border-r" : ""} ${iso ? "" : "bg-surface/60"}`}>
                {iso && <span className={`text-sm tabular-nums ${iso === today ? "inline-grid size-7 place-items-center rounded-full bg-accent font-bold text-accent-foreground" : "text-muted-foreground"}`}>{n}</span>}
                <ul className="mt-1 space-y-1">
                  {list.slice(0, 3).map((e) => <li key={e.id} className={`truncate border-l-2 pl-1.5 text-xs font-semibold leading-5 ${TONE[e.kind]}`}>{e.title}</li>)}
                  {list.length > 3 && <li className="text-xs text-muted-foreground">{list.length - 3} more</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <div className={agenda.length ? "md:mt-6" : "md:hidden"}>
        <h3 className="mt-4 text-sm font-semibold text-muted-foreground md:sr-only">{agenda.length ? `What is on in ${label}` : ""}</h3>
        {agenda.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">Nothing is scheduled in {label} yet.</p>
        ) : (
          <ul className="divide-y">
            {agenda.map((e) => (
              <li key={e.id} className="grid grid-cols-[8.5rem_1fr] gap-3 py-3 text-sm">
                <span className="font-semibold tabular-nums text-primary">{short(e.date)}{e.end ? ` to ${short(e.end)}` : ""}</span>
                <span>
                  {e.href ? <Link href={e.href} className="font-semibold hover:text-primary hover:underline">{e.title}</Link> : <span className="font-semibold">{e.title}</span>}
                  <span className="block text-muted-foreground">{e.kind === "event" ? `Event${e.time ? `, ${e.time}` : ""}` : DATE_KINDS[e.kind]}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
