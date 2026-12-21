import { IntroFirst } from "../../../components/intro/intro-first";
import { HomePages } from "../../../components/site/home-pages";
import { publishedSite } from "../../../lib/site/public";

/** The home page is a set of separate pages. The visitor moves between them with the navigation tabs;
 *  scrolling only ever moves within the page that is on screen. What each page says, which pages exist and their
 *  order in the menu come from the website builder (/admin/website). */
export default async function HomePage() {
  const site = await publishedSite();
  return (
    <>
      <IntroFirst />
      <HomePages site={site} />
    </>
  );
}
