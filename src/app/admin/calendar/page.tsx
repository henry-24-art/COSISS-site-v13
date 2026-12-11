import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/dal";
import { content, localNow } from "../../../lib/content/store";
import { DATE_KINDS } from "../../../lib/content/types";
import { day } from "../../../lib/format";
import { DataTable, PageHeader, Panel, Pill } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { DateForm } from "../../../components/admin/content-forms";
import { MonthCalendar, monthFrom } from "../../../components/calendar/month-calendar";
import { deleteDateAction, saveDateAction } from "../content-actions";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Calendar days (EVT-01): exams, breaks, meetings and deadlines next to the events, for the website and the portal. */
export default async function CalendarAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/calendar", "calendar.manage");
  const sp = await searchParams;
  const today = localNow().slice(0, 10);
  const month = monthFrom(sp.m, today);
  const c = content();
  const editing = typeof sp.edit === "string" ? c.dates.find((d) => d.id === sp.edit) : undefined;
  const dates = [...c.dates].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="space-y-10">
      {sp.done === "published" && <Notice tone="success" title="Saved. It is on the calendar." />}
      {sp.done === "draft" && <Notice tone="info" title="Saved as a draft. Only staff can see it." />}
      {sp.done === "deleted" && <Notice tone="info" title="Date removed." />}
      <PageHeader title="Calendar" description="Add the dates people plan around. Events you publish appear here on their own." />
      <div className="grid gap-10 xl:grid-cols-[1fr_24rem]">
        <MonthCalendar month={month} today={today} base="/admin/calendar" events={c.events.filter((e) => e.status !== "draft")} dates={c.dates} eventHref={(e) => `/admin/events/${e.id}`} />
        <Panel title={editing ? "Edit date" : "Add a date"} action={editing && <Link href="/admin/calendar" className="text-sm font-semibold text-primary hover:underline">Add new instead</Link>}>
          <DateForm key={editing?.id ?? "new"} action={saveDateAction.bind(null, editing?.id ?? null)} day={editing} />
        </Panel>
      </div>
      <Panel title="All dates">
        <DataTable caption="Calendar dates" head={["When", "What", "Type", "Who sees it", "Status", ""]} minWidth={760}
          empty={dates.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No dates added yet.</p> : undefined}>
          {dates.map((d) => (
            <tr key={d.id}>
              <td className="whitespace-nowrap p-3">{day(d.date)}{d.endDate && d.endDate !== d.date ? ` to ${day(d.endDate)}` : ""}</td>
              <td className="p-3 font-semibold">{d.title}{d.note && <span className="block text-xs font-normal text-muted-foreground">{d.note}</span>}</td>
              <td className="p-3">{DATE_KINDS[d.kind]}</td>
              <td className="p-3">{d.audience === "public" ? "Everyone" : "Members"}</td>
              <td className="p-3">{d.status === "published" ? <Pill tone="green">On the calendar</Pill> : <Pill>Draft</Pill>}</td>
              <td className="p-3">
                <div className="flex justify-end gap-3 text-sm font-semibold">
                  <Link href={`/admin/calendar?edit=${d.id}&m=${d.date.slice(0, 7)}`} className="text-primary hover:underline">Edit</Link>
                  <form action={deleteDateAction.bind(null, d.id)}><button className="text-destructive hover:underline">Remove</button></form>
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </div>
  );
}
