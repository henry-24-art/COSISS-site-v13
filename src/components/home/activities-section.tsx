import { ArrowUpRight, Lightbulb } from "lucide-react";
import { ACTIVITY_ICONS } from "./activity-icons";
import { Reveal } from "../motion/reveal";
import { Backdrop } from "../shared/backdrop";
import { Flock } from "../motion/flock";
import { StandInImage } from "../shared/image-placeholder";
import { SectionHeading } from "../shared/section-heading";
import { sitePhoto } from "../../lib/site/photos";
import type { SiteView } from "../../lib/site/public";

/** Activities as an architectural index: ruled rows that slide and underline on hover. Edited in the website builder. */
export function ActivitiesSection({ site }: { site: SiteView }) {
  const a = site.doc.activities;
  const photo = sitePhoto(a.image, site.media, "(min-width: 1024px) 42vw, 100vw");
  return (
    <section id="activities" data-builder="activities" className="bg-background py-24 lg:py-36">
      <Backdrop kind="code" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-[0.8fr_1.4fr] lg:gap-20 lg:px-10">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading title={a.title} em={a.em} intro={a.intro} />
          {photo && (
            <Reveal curtain className="mt-10 hidden lg:block">
              <StandInImage photo={photo} aspect="aspect-[4/3]" rounded="rounded-none" />
            </Reveal>
          )}
        </div>
        <ul className="border-t">
          {a.items.map((item, i) => {
            const Icon = ACTIVITY_ICONS[item.icon] ?? Lightbulb;
            return (
              <Flock as="li" key={i} index={i % 3} className="group border-b">
                <div className="flex items-start gap-5 py-8 transition-all duration-500 ease-out hover:bg-surface hover:pl-4 focus-within:bg-surface sm:gap-8">
                  <div className="flex-1">
                    <h3 className="display text-[clamp(1.7rem,3vw,2.6rem)] leading-[1.05]">
                      <span className="draw-line pb-1">{item.title}</span>
                    </h3>
                    <p className="mt-3 max-w-md text-muted-foreground">{item.text}</p>
                  </div>
                  <Icon className="mt-2 size-6 shrink-0 text-primary opacity-60 transition-all duration-300 group-hover:rotate-12 group-hover:text-accent group-hover:opacity-100" aria-hidden="true" />
                  <ArrowUpRight className="mt-2 hidden size-5 shrink-0 -translate-x-2 text-accent opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 sm:block" aria-hidden="true" />
                </div>
              </Flock>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
