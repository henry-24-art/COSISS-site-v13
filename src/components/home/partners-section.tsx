import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Backdrop } from "../shared/backdrop";
import { Flock } from "../motion/flock";
import { SectionHeading } from "../shared/section-heading";
import { resolveHref } from "../../lib/site/schema";
import type { SiteView } from "../../lib/site/public";

/** Partnership areas as a hairline matrix: cells fill navy on hover. Partners are added in the website builder. */
export function PartnersSection({ site, base = "/home" }: { site: SiteView; base?: string }) {
  const p = site.doc.partners;
  const cell = "group flex h-full min-h-48 flex-col justify-between p-7 transition-colors duration-500 hover:bg-band hover:text-white";
  return (
    <section id="partners" data-builder="partners" className="bg-background py-24 lg:py-36">
      <Backdrop kind="mesh" />
      <div className="relative mx-auto max-w-7xl px-5 lg:px-10">
        <SectionHeading title={p.title} em={p.em} intro={p.intro} />
        <ul className="mt-16 grid gap-px border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {p.items.map((item, i) => {
            const body = (
              <>
                <div className="flex items-start justify-between">
                  <ArrowUpRight className="size-5 text-muted-foreground transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="display text-[1.9rem] leading-[1.05]">{item.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground transition-colors group-hover:text-band-muted">{item.detail}</p>
                </div>
              </>
            );
            const external = item.href.startsWith("http");
            return (
              <Flock as="li" key={i} index={i % 3} className="bg-background">
                {external ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className={cell}>{body}</a>
                ) : (
                  <Link href={resolveHref(item.href || "#connect", base)} className={cell}>{body}</Link>
                )}
              </Flock>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
