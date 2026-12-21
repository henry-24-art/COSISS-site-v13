import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "../ui/button";
import { Backdrop } from "../shared/backdrop";
import { StandInImage } from "../shared/image-placeholder";
import { resolveHref } from "../../lib/site/schema";
import { sitePhoto } from "../../lib/site/photos";
import type { SiteView } from "../../lib/site/public";

const line = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** Opening: one full-width column. The headline spans the whole hero; everything else hangs off it.
 *  Words, buttons and picture come from the website builder. */
export function HeroSection({ site, base = "/home" }: { site: SiteView; base?: string }) {
  const h = site.doc.hero;
  const photo = sitePhoto(h.image, site.media, "100vw");
  return (
    <section data-enter data-builder="hero" className="hero-editorial relative isolate overflow-hidden bg-background">
      <Backdrop kind="network" />
      <div className="mx-auto flex min-h-[calc(100svh-76px)] max-w-[1480px] flex-col justify-between px-5 pb-24 pt-10 sm:px-8 lg:px-12 lg:pb-24 lg:pt-14">
        {h.eyebrow && (
          <p className="label flex flex-wrap items-center gap-x-4 gap-y-1 text-foreground/85">{h.eyebrow}</p>
        )}

        <div className="py-10 lg:py-6">
          <h1 className="hero-title w-full text-[clamp(3rem,9.6vw,9.5rem)]">
            {h.line1 && <span className="mask-line"><span style={line(0)}>{h.line1}</span></span>}
            {h.line2 && <span className="mask-line"><span style={line(1)}><em>{h.line2}</em></span></span>}
          </h1>
          <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
            {h.lead && (
              <p className="anim-rise prose-lead max-w-[46rem] text-foreground/80" style={line(5)}>{h.lead}</p>
            )}
            <div className="anim-rise flex flex-wrap gap-3" style={line(6)}>
              {h.primary.label && (
                <Button asChild size="lg" variant="gold" className="cosiss-btn-motion h-14 rounded-none px-7 text-sm font-bold uppercase tracking-[.1em]">
                  <Link href={resolveHref(h.primary.href || "/sign-up", base)}>{h.primary.label} <ArrowUpRight className="ml-2 size-4" /></Link>
                </Button>
              )}
              {h.secondary.label && (
                <Button asChild size="lg" variant="outline" className="cosiss-btn-motion h-14 rounded-none border-foreground/25 bg-transparent px-7 text-sm font-bold uppercase tracking-[.1em] hover:border-primary hover:bg-primary hover:text-white">
                  <Link href={resolveHref(h.secondary.href || "#events", base)}>{h.secondary.label}</Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {photo && (
          <div className="anim-rise" style={line(7)}>
            <StandInImage photo={photo} aspect="aspect-[21/9]" rounded="rounded-none" priority />
          </div>
        )}
      </div>
    </section>
  );
}
