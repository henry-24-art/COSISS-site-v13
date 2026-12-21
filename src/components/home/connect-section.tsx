import { SectionHeading } from "../shared/section-heading";
import { ConnectForm } from "./connect-form";
import { Backdrop } from "../shared/backdrop";
import type { SiteView } from "../../lib/site/public";

/** Mentorship registration. Server component wrapping the unchanged client form; the words come from the builder. */
export function ConnectSection({ site }: { site: SiteView }) {
  const c = site.doc.connect;
  return (
    <section id="connect" data-builder="connect" className="bg-surface py-24 lg:py-36">
      <Backdrop kind="signal" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:gap-24 lg:px-10">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading title={c.title} em={c.em} intro={c.intro} />
          {c.note && (
            <p className="mt-8 max-w-md border-l-2 border-accent pl-4 text-base leading-relaxed text-muted-foreground">{c.note}</p>
          )}
        </div>
        <div className="border bg-card p-6 sm:p-10">
          <ConnectForm />
        </div>
      </div>
    </section>
  );
}
