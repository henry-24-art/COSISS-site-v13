import Link from "next/link";
import { Button } from "../ui/button";
import { Reveal } from "../motion/reveal";
import { Backdrop } from "../shared/backdrop";
import { resolveHref } from "../../lib/site/schema";
import type { SiteView } from "../../lib/site/public";

/** Closing scene: oversized call-to-action, a slow marquee of the society's verbs, and the giant wordmark bleeding off
 *  the bottom edge. The wordmark and marquee are decorative and hidden from assistive tech. Edited in the builder. */
export function JoinSection({ site, base = "/home" }: { site: SiteView; base?: string }) {
  const j = site.doc.join;
  const strip = j.words.filter(Boolean);
  return (
    <section id="join" data-builder="join" className="overflow-hidden border-t border-foreground/10 bg-surface">
      <Backdrop kind="aurora" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 pt-24 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:pt-36">
        <Reveal>
          {j.eyebrow && <p className="label mb-6 text-accent">{j.eyebrow}</p>}
          <h2 className="display max-w-4xl text-[clamp(2.8rem,7vw,6.5rem)] text-balance">
            <span className="heading-lead">{j.headline}</span> {j.strong && <strong>{j.strong}</strong>}
          </h2>
          {j.text && <p className="mt-6 max-w-lg text-lg text-muted-foreground">{j.text}</p>}
        </Reveal>
        {j.button.label && (
          <Button asChild size="lg" variant="gold" className="cosiss-btn-motion w-fit">
            <Link href={resolveHref(j.button.href || "/sign-up", base)}>{j.button.label}</Link>
          </Button>
        )}
      </div>

      {strip.length > 0 && (
        <div aria-hidden="true" className="mt-20 overflow-hidden border-y border-foreground/10 py-4">
          <div className="marquee-track">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center">
                {[...strip, ...strip].map((w, i) => (
                  <span key={`${k}-${i}`} className="display flex items-center text-[2.4rem] text-primary/85">
                    <em className="px-8">{w}</em><span className="text-accent">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <p aria-hidden="true" className="mt-10 translate-y-[0.12em] select-none whitespace-nowrap text-center font-display text-[clamp(5rem,26vw,22rem)] leading-[0.8] tracking-[-0.05em] text-primary">
        COSISS
      </p>
    </section>
  );
}
