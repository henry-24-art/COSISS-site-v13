import { cacheLife, cacheTag } from "next/cache";
import { content } from "../content/store";
import { syncFromRemote } from "../data/persist";
import type { MediaItem } from "../content/types";
import { draftSiteDoc, publishedSiteDoc } from "./store";
import type { SiteDoc } from "./schema";

/** What a page of the website needs from the builder: the document and the library pictures it uses. */
export type SiteView = { doc: SiteDoc; media: Record<string, MediaItem>; preview: boolean };

function view(doc: SiteDoc, preview: boolean): SiteView {
  const used = new Set<string>();
  JSON.stringify(doc, (k, v) => { if (k === "media" && typeof v === "string") used.add(v); return v; });
  const media = Object.fromEntries(content().media.filter((m) => used.has(m.id)).map((m) => [m.id, m]));
  return { doc, media, preview };
}

/** The live site. Cached with the rest of the content and refreshed by updateTag("content") when someone publishes. */
export async function publishedSite(): Promise<SiteView> {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  await syncFromRemote();
  return view(publishedSiteDoc(), false);
}

/** The builder's preview: never cached. Only call it after checking the person may edit the website. */
export async function draftSite(): Promise<SiteView> {
  await syncFromRemote();
  return view(draftSiteDoc(), true);
}
