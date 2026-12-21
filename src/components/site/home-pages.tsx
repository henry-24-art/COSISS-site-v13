import { Pager } from "../motion/pager";
import { Footer } from "../layout/footer";
import { HeroSection } from "../home/hero-section";
import { AboutSection } from "../home/about-section";
import { WordHighlightBand } from "../home/word-highlight-band";
import { ActivitiesSection } from "../home/activities-section";
import { EventsSection } from "../home/events-section";
import { NewsSection } from "../home/news-section";
import { RecognitionSection } from "../home/recognition-section";
import { PartnersSection } from "../home/partners-section";
import { ConnectSection } from "../home/connect-section";
import { JoinSection } from "../home/join-section";
import type { SiteView } from "../../lib/site/public";

/** The home site's pages, built from one SiteView: the published one on /home, the draft in the builder's preview.
 *  `base` is the route the in-page links point at ("/home", or "/site-preview" inside the builder). */
export function HomePages({ site, base = "/home" }: { site: SiteView; base?: string }) {
  const d = site.doc;
  return (
    <Pager
      enabled={d.pages.filter((p) => p.enabled).map((p) => p.id)}
      pages={{
        home: <HeroSection site={site} base={base} />,
        about: (<><AboutSection site={site} base={base} /><WordHighlightBand eyebrow={d.principle.eyebrow} sentence={d.principle.sentence} /></>),
        activities: <ActivitiesSection site={site} />,
        events: <EventsSection site={site} />,
        news: <NewsSection site={site} />,
        recognition: <RecognitionSection site={site} />,
        partners: <PartnersSection site={site} base={base} />,
        connect: <ConnectSection site={site} />,
        contact: (<><JoinSection site={site} base={base} /><Footer site={site} base={base} /></>),
      }}
    />
  );
}
