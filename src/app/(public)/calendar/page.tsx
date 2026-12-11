import type { Metadata } from "next";
import { Suspense } from "react";
import { publishedContent } from "../../../lib/content/public";
import { MonthCalendar, monthFrom } from "../../../components/calendar/month-calendar";

export const metadata: Metadata = { title: "Calendar | COSISS", description: "COSISS events and key dates at MUBAS." };

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Public calendar (EVT-01): published events and the key dates marked for everyone. */
export default function CalendarPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-32 lg:px-10 lg:pt-40">
      <h1 className="display text-[clamp(3rem,8vw,6rem)]">Calendar</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">Events, exams, breaks and deadlines. Members see a few more dates in their portal.</p>
      <div className="mt-12">
        <Suspense fallback={<div className="h-96 border-t border-foreground/80" />}>
          <Month searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Month({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { events, dates, today } = await publishedContent();
  const month = monthFrom(sp.m, today);
  return <MonthCalendar month={month} today={today} base="/calendar" events={events.filter((e) => e.status !== "cancelled")} dates={dates} eventHref={() => "/account/events"} />;
}
