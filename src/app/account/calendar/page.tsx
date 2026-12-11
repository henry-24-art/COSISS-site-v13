import { requireUser } from "../../../lib/auth/dal";
import { content, localNow } from "../../../lib/content/store";
import { PageHeader } from "../../../components/dash/ui";
import { MonthCalendar, monthFrom } from "../../../components/calendar/month-calendar";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** The society calendar for members: published events plus key dates, including members-only dates. */
export default async function CalendarPage({ searchParams }: { searchParams: SP }) {
  await requireUser("/account/calendar");
  const sp = await searchParams;
  const today = localNow().slice(0, 10);
  const month = monthFrom(sp.m, today);
  const c = content();
  return (
    <div className="space-y-8">
      <PageHeader title="Calendar" description="Events, exams, breaks, meetings and deadlines, as the executive publishes them." />
      <MonthCalendar month={month} today={today} base="/account/calendar"
        events={c.events.filter((e) => e.status === "published" || e.status === "past")}
        dates={c.dates.filter((d) => d.status === "published")}
        eventHref={() => "/account/events"} />
    </div>
  );
}
