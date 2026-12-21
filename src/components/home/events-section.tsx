import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Button } from "../ui/button";
import { Backdrop } from "../shared/backdrop";
import { Flock } from "../motion/flock";
import { SectionHeading } from "../shared/section-heading";
import { publishedContent } from "../../lib/content/public";
import { day, mwk, toDate } from "../../lib/format";
import type { SiteView } from "../../lib/site/public";

const when = (iso: string) => toDate(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Blantyre" });

/** Events: the next published event as a feature on a navy-framed card, the three after it beside it.
 *  Everything comes from the admin console; with nothing published, the section says so plainly. */
export async function EventsSection({ site }: { site: SiteView }) {
  const t = site.doc.events;
  const { upcoming } = await publishedContent();
  const [featured, ...rest] = upcoming;
  return (
    <section id="events" data-builder="events" className="bg-surface py-24 lg:py-36">
      <Backdrop kind="calendar" />
      <div className="relative mx-auto max-w-7xl px-5 lg:px-10">
        <SectionHeading title={t.title} em={t.em} intro={t.intro} />
        {!featured ? (
          <div className="mt-16 flex flex-col items-start gap-6 border-t border-foreground pt-8 sm:flex-row sm:items-end sm:justify-between">
            <p className="display max-w-xl text-[clamp(1.8rem,3.4vw,2.8rem)] leading-tight">{t.empty}</p>
            <Button asChild size="lg" variant="outline" className="cosiss-btn-motion rounded-none"><Link href="/calendar">See the calendar</Link></Button>
          </div>
        ) : (
          <div className="mt-16 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <Flock as="article" className="relative flex flex-col overflow-hidden border-2 border-primary bg-[#f2f5ff] p-8 lg:p-12">
              <p className="text-sm font-bold text-accent">{when(featured.date)}</p>
              <h3 className="display mt-6 max-w-lg text-[clamp(2.2rem,4.4vw,3.8rem)] text-primary">{featured.title}</h3>
              <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" aria-hidden="true" />{featured.venue}</p>
              <p className="mt-6 max-w-md text-muted-foreground">{featured.summary}</p>
              <p className="mt-5 text-sm text-muted-foreground">
                {featured.priceMember || featured.priceNonMember ? `Members ${featured.priceMember ? mwk(featured.priceMember) : "free"}, others ${featured.priceNonMember ? mwk(featured.priceNonMember) : "free"}.` : "Free to attend."} Register by {day(featured.deadline)}.
              </p>
              <Button asChild size="lg" variant="gold" className="cosiss-btn-motion mt-10 w-fit">
                <Link href="/account/events">{featured.mode === "apply" ? "Apply to take part" : "Book a place"}</Link>
              </Button>
            </Flock>
            <ul className="flex flex-col border-t border-foreground">
              {rest.slice(0, 3).map((e, i) => (
                <Flock as="li" key={e.id} index={i + 1} className="flex-1 border-b">
                  <Link href="/account/events" className="group flex h-full items-center justify-between gap-4 px-1 py-8 transition-all duration-500 hover:bg-card hover:px-5">
                    <div>
                      <p className="text-sm font-bold text-primary dark:text-accent">{day(e.date)}</p>
                      <h3 className="display mt-2 text-[1.9rem] leading-[1.05]">{e.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{e.venue}</p>
                    </div>
                    <ArrowRight className="size-6 shrink-0 text-muted-foreground transition-all duration-300 group-hover:translate-x-1.5 group-hover:text-accent" aria-hidden="true" />
                  </Link>
                </Flock>
              ))}
              <li className="py-6"><Link href="/calendar" className="font-semibold text-primary hover:underline">Full calendar</Link></li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
