import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "../motion/reveal";
import { Flock } from "../motion/flock";
import { Backdrop } from "../shared/backdrop";
import { StandInImage } from "../shared/image-placeholder";
import { SectionHeading } from "../shared/section-heading";
import { resolveHref } from "../../lib/site/schema";
import { sitePhoto } from "../../lib/site/photos";
import type { SiteView } from "../../lib/site/public";

/** About: asymmetric editorial spread. Oversized title across the grid, photograph on a curtain reveal,
 *  mission and vision as margin notes. Everything here is edited in the website builder. */
export function AboutSection({ site, base = "/home" }: { site: SiteView; base?: string }) {
  const a = site.doc.about;
  const photo = sitePhoto(a.image, site.media, "(min-width: 1024px) 40vw, 100vw");
  return (
    <section id="about" data-builder="about" className="bg-surface py-24 lg:py-36">
      <Backdrop kind="contours" />
      <div className="relative mx-auto max-w-7xl px-5 lg:px-10">
        <SectionHeading title={a.title} em={a.em} />
        <div className="mt-16 grid items-start gap-12 lg:mt-24 lg:grid-cols-12 lg:gap-10">
          {photo && (
            <div className="lg:col-span-5 lg:-mt-8">
              <Reveal curtain><StandInImage photo={photo} aspect="aspect-[4/5]" rounded="rounded-none" /></Reveal>
            </div>
          )}
          <div className={photo ? "lg:col-span-6 lg:col-start-7" : "lg:col-span-10"}>
            {a.lead && (
              <Reveal index={2}>
                <p className="display text-[clamp(1.6rem,2.8vw,2.4rem)] leading-[1.15] tracking-[-0.02em]">{a.lead}</p>
              </Reveal>
            )}
            {a.facts.length > 0 && (
              <dl className="mt-12 grid gap-px overflow-hidden border bg-border sm:grid-cols-2">
                {a.facts.map((f, i) => (
                  <Flock key={i} index={3 + i} className="bg-background p-6">
                    <dt className="text-lg font-extrabold tracking-tight text-foreground">{f.label}</dt>
                    <dd className="mt-2 text-base leading-relaxed text-muted-foreground">{f.text}</dd>
                  </Flock>
                ))}
              </dl>
            )}
            {a.link.label && (
              <Link href={resolveHref(a.link.href || "#activities", base)} className="group mt-10 inline-flex items-center gap-2 font-medium">
                <span className="draw-line pb-1">{a.link.label}</span>
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
