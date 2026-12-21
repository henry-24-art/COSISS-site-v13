import { Backdrop } from "../shared/backdrop";
import { Flock } from "../motion/flock";
import { StandInImage } from "../shared/image-placeholder";
import { SectionHeading } from "../shared/section-heading";
import { sitePhoto } from "../../lib/site/photos";
import type { SiteView } from "../../lib/site/public";

/** Recognised members (CMS-01, CMS-05): award winners and outstanding members, edited in the website builder. */
export function RecognitionSection({ site }: { site: SiteView }) {
  const r = site.doc.recognition;
  return (
    <section id="recognition" data-builder="recognition" className="bg-surface py-24 lg:py-36">
      <Backdrop kind="circuit" />
      <div className="relative mx-auto max-w-7xl px-5 lg:px-10">
        <SectionHeading title={r.title} em={r.em} intro={r.intro} />
        <ul className="mt-20 grid gap-14 sm:grid-cols-3 sm:gap-8">
          {r.people.map((m, i) => {
            const photo = sitePhoto(m.image, site.media, "(min-width: 640px) 30vw, 18rem");
            return (
              <Flock as="li" key={i} index={i % 3} className={`group ${i % 3 === 1 ? "sm:mt-20" : i % 3 === 2 ? "sm:mt-8" : ""}`}>
                <div className="relative mx-auto w-full max-w-[18rem] sm:max-w-none">
                  {photo ? (
                    <StandInImage
                      photo={photo}
                      aspect="aspect-[3/4]"
                      rounded="rounded-t-full"
                      className="ring-2 ring-accent ring-offset-8 ring-offset-surface transition-transform duration-700 ease-out group-hover:-translate-y-2"
                    />
                  ) : (
                    <div aria-hidden="true" className="aspect-[3/4] rounded-t-full bg-primary/5 ring-2 ring-accent ring-offset-8 ring-offset-surface" />
                  )}
                </div>
                <h3 className="display mt-8 text-[2rem] leading-[1.05] text-primary">{m.name}</h3>
                <p className="mt-2 text-lg text-muted-foreground">{m.award}</p>
                <p className="mt-2 text-base font-bold text-accent">{m.year}</p>
              </Flock>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
