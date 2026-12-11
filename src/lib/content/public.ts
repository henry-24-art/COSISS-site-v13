import { cacheLife, cacheTag } from "next/cache";
import { content } from "./store";
import { syncFromRemote } from "../data/persist";
import type { Announcement, CalendarDay, MediaItem, NewsPost } from "./types";
import type { EventRecord } from "../auth/user";

/** Published content for public pages. Cached and tagged "content"; every admin save calls updateTag("content"),
 *  so changes show at once without a redeploy (CMS-20). */

export type PublicEvent = EventRecord & { banner: MediaItem | null };
export type PublicNews = NewsPost & { cover: MediaItem | null };

export async function publishedContent() {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  await syncFromRemote();
  const c = content();
  const media = (id: string | null | undefined) => (id ? c.media.find((m) => m.id === id) ?? null : null);
  const events: PublicEvent[] = c.events
    .filter((e) => e.status === "published" || e.status === "cancelled" || e.status === "past")
    .map((e) => ({ ...e, banner: media(e.bannerId) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const news: PublicNews[] = c.news
    .filter((p) => p.status === "published")
    .map((p) => ({ ...p, cover: media(p.coverId) }))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const dates: CalendarDay[] = c.dates.filter((d) => d.status === "published" && d.audience === "public");
  // Inside the cache scope the clock is read once per cache entry (at most a few minutes old), which is fine for "upcoming".
  const now = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 16);
  const upcoming = events.filter((e) => e.status === "published" && e.endTime >= now);
  const today = now.slice(0, 10);
  const notices: Announcement[] = c.announcements
    .filter((a) => a.status === "published" && a.audience === "public" && (!a.expires || a.expires >= today))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const gallery: MediaItem[] = c.media.filter((m) => m.gallery);
  return { events, upcoming, news, dates, notices, gallery, today };
}
