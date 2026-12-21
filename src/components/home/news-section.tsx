import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "../motion/reveal";
import { Backdrop } from "../shared/backdrop";
import { Flock } from "../motion/flock";
import { StandInImage } from "../shared/image-placeholder";
import { SectionHeading } from "../shared/section-heading";
import { publishedContent } from "../../lib/content/public";
import { NEWS_CATEGORIES, mediaPhoto } from "../../lib/content/types";
import { day } from "../../lib/format";
import type { SiteView } from "../../lib/site/public";

/** News as a printed dispatch: the latest article large with its cover, three more in a ruled column.
 *  With only one article, its text sits beside the cover. Articles come from the admin console. */
export async function NewsSection({ site }: { site: SiteView }) {
  const t = site.doc.news;
  const { news, notices, gallery } = await publishedContent();
  const [lead, ...rest] = news;
  return (
    <section id="news" data-builder="news" className="bg-background py-24 lg:py-36">
      <Backdrop kind="press" />
      <div className="relative mx-auto max-w-7xl px-5 lg:px-10">
        <SectionHeading title={t.title} em={t.em} />
        {notices.length > 0 && (
          <section aria-labelledby="notices" className="mt-14 border-l-[3px] border-accent pl-5">
            <h3 id="notices" className="text-sm font-bold text-primary">Notices</h3>
            <ul className="mt-2 space-y-3">
              {notices.slice(0, 3).map((a) => (
                <li key={a.id}><p className="font-semibold">{a.title}</p><p className="max-w-2xl text-muted-foreground">{a.body}</p></li>
              ))}
            </ul>
          </section>
        )}
        {!lead ? (
          <p className="display mt-16 max-w-xl border-t border-foreground pt-8 text-[clamp(1.8rem,3.4vw,2.8rem)] leading-tight">{t.empty}</p>
        ) : (
          <div className="mt-16 grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
            <article className={rest.length ? "group" : "group lg:col-span-2 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16"}>
              {lead.cover && <Reveal curtain><StandInImage photo={mediaPhoto(lead.cover, "(min-width: 1024px) 55vw, 100vw")} aspect="aspect-[16/10]" rounded="rounded-none" /></Reveal>}
              <Reveal index={1}>
                <p className={`mt-6 text-sm font-semibold text-muted-foreground ${rest.length ? "" : "lg:mt-0"}`}><span className="text-accent">{NEWS_CATEGORIES[lead.category]}</span>, {lead.publishedAt ? day(lead.publishedAt) : ""}</p>
                <h3 className="display mt-3 text-[clamp(2rem,4vw,3.4rem)]">{lead.title}</h3>
                <p className="mt-4 max-w-xl text-muted-foreground">{lead.excerpt}</p>
                <Link href={`/news/${lead.slug}`} className="group/l mt-6 inline-flex items-center gap-2 font-medium">
                  <span className="draw-line pb-1">Read the article</span>
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </Reveal>
            </article>
            {rest.length > 0 && (
              <ul className="border-t border-foreground">
                {rest.slice(0, 3).map((n, i) => (
                  <Flock as="li" key={n.id} index={i} className="group flex gap-5 border-b py-6">
                    {n.cover && <StandInImage photo={mediaPhoto(n.cover, "96px")} aspect="aspect-square" rounded="rounded-none" className="w-24 shrink-0" />}
                    <div>
                      <p className="text-sm font-semibold text-muted-foreground">{NEWS_CATEGORIES[n.category]}, {n.publishedAt ? day(n.publishedAt) : ""}</p>
                      <h3 className="display mt-2 text-[1.6rem] leading-[1.08]"><Link href={`/news/${n.slug}`} className="draw-line pb-0.5">{n.title}</Link></h3>
                    </div>
                  </Flock>
                ))}
              </ul>
            )}
          </div>
        )}
        {gallery.length > 0 && (
          <p className="mt-12"><Link href="/gallery" className="group/l inline-flex items-center gap-2 font-medium"><span className="draw-line pb-1">See the photo gallery</span><ArrowUpRight className="size-4" aria-hidden="true" /></Link></p>
        )}
      </div>
    </section>
  );
}
