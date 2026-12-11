import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { EventRecord } from "../auth/user";
import { localStamp } from "../format";
import type { Announcement, CalendarDay, MediaItem, NewsPost } from "./types";

/** Content store for news, events, calendar days and the media library.
 *  Kept on local disk, as the TRD (section 3.5) plans for production: one JSON file plus a folder of images under
 *  CONTENT_DIR (default ./.data). It starts empty: nothing appears on the site or in the portal until an admin publishes it. */

type Content = { news: NewsPost[]; announcements: Announcement[]; events: EventRecord[]; dates: CalendarDay[]; media: MediaItem[] };

const DIR = process.env.CONTENT_DIR ?? join(process.cwd(), ".data");
const FILE = join(DIR, "content.json");
export const MEDIA_DIR = join(DIR, "media");

const g = globalThis as unknown as { __cosissContent?: Content };

function load(): Content {
  try {
    const raw = JSON.parse(readFileSync(FILE, "utf8")) as Partial<Content>;
    return { news: raw.news ?? [], announcements: raw.announcements ?? [], events: raw.events ?? [], dates: raw.dates ?? [], media: raw.media ?? [] };
  } catch {
    return { news: [], announcements: [], events: [], dates: [], media: [] };
  }
}

export function content(): Content {
  return (g.__cosissContent ??= load());
}

function save() {
  mkdirSync(DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(content(), null, 2));
  renameSync(tmp, FILE);
}

const now = localStamp;
const shortId = () => randomUUID().replace(/-/g, "").slice(0, 12);

export function slugify(title: string) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "post";
  let slug = base;
  for (let n = 2; content().news.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
  return slug;
}

/* ---------------- media (CMS-12, CMS-18) ---------------- */

export const MAX_UPLOAD = 8 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "png", "webp", "avif", "gif"]);

/** Checks the bytes really are an image, strips metadata, and stores a 1600px and a 640px WebP. */
export async function saveUpload(file: File, alt: string, by: string): Promise<MediaItem> {
  if (file.size > MAX_UPLOAD) throw new Error("That image is larger than 8 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const meta = await sharp(buf).metadata().catch(() => null);
  if (!meta?.format || !ALLOWED.has(meta.format)) throw new Error("Upload a JPG, PNG, WebP or AVIF image.");
  const id = `m${shortId()}`;
  mkdirSync(MEDIA_DIR, { recursive: true });
  const full = await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(MEDIA_DIR, `${id}.webp`));
  await sharp(buf).rotate().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 76 }).toFile(join(MEDIA_DIR, `${id}-640.webp`));
  const item: MediaItem = { id, alt, width: full.width, height: full.height, bytes: full.size, original: file.name.slice(0, 120), uploadedAt: now(), uploadedBy: by };
  content().media.unshift(item);
  save();
  return item;
}

export function updateMedia(id: string, patch: Pick<MediaItem, "alt" | "gallery" | "caption">) {
  const m = content().media.find((x) => x.id === id);
  if (!m) return null;
  Object.assign(m, patch); save();
  return m;
}

/** Where an image is used, so it can't be deleted from under a published post. */
export function mediaUsage(id: string) {
  const c = content();
  return [
    ...c.news.filter((p) => p.coverId === id).map((p) => `News: ${p.title}`),
    ...c.events.filter((e) => e.bannerId === id).map((e) => `Event: ${e.title}`),
  ];
}

export function deleteMedia(id: string) {
  const c = content();
  const i = c.media.findIndex((x) => x.id === id);
  if (i < 0) return false;
  c.media.splice(i, 1);
  for (const f of [`${id}.webp`, `${id}-640.webp`]) { const p = join(MEDIA_DIR, f); if (existsSync(p)) unlinkSync(p); }
  save();
  return true;
}

export const mediaById = (id: string | null | undefined) => (id ? content().media.find((m) => m.id === id) ?? null : null);

/* ---------------- news (CMS-04) ---------------- */

export function saveNews(input: Omit<NewsPost, "id" | "slug" | "publishedAt" | "updatedAt">, id?: string) {
  const c = content();
  const existing = id ? c.news.find((p) => p.id === id) : undefined;
  if (existing) {
    Object.assign(existing, input, { updatedAt: now(), publishedAt: input.status === "published" ? existing.publishedAt ?? now() : existing.publishedAt });
    save();
    return existing;
  }
  const post: NewsPost = { ...input, id: `n${shortId()}`, slug: slugify(input.title), updatedAt: now(), publishedAt: input.status === "published" ? now() : null };
  c.news.unshift(post);
  save();
  return post;
}

export function deleteNews(id: string) {
  const c = content();
  const i = c.news.findIndex((p) => p.id === id);
  if (i < 0) return false;
  c.news.splice(i, 1); save();
  return true;
}

/* ---------------- announcements ---------------- */

export function saveAnnouncement(input: Omit<Announcement, "id" | "publishedAt" | "updatedAt">, id?: string) {
  const c = content();
  const existing = id ? c.announcements.find((a) => a.id === id) : undefined;
  if (existing) {
    Object.assign(existing, input, { updatedAt: now(), publishedAt: input.status === "published" ? existing.publishedAt ?? now() : existing.publishedAt });
    save();
    return existing;
  }
  const a: Announcement = { ...input, id: `a${shortId()}`, updatedAt: now(), publishedAt: input.status === "published" ? now() : null };
  c.announcements.unshift(a);
  save();
  return a;
}

export function deleteAnnouncement(id: string) {
  const c = content();
  const i = c.announcements.findIndex((a) => a.id === id);
  if (i < 0) return false;
  c.announcements.splice(i, 1); save();
  return true;
}

/** Published and not yet expired, newest first. */
export function activeAnnouncements(includeMembers: boolean, now = localNow()) {
  const today = now.slice(0, 10);
  return content().announcements
    .filter((a) => a.status === "published" && (includeMembers || a.audience === "public") && (!a.expires || a.expires >= today))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

/* ---------------- events (EVT-02, EVT-07) ---------------- */

export function saveEvent(input: Omit<EventRecord, "id" | "updatedAt">, id?: string) {
  const c = content();
  const existing = id ? c.events.find((e) => e.id === id) : undefined;
  if (existing) { Object.assign(existing, input, { updatedAt: now() }); save(); return existing; }
  const ev: EventRecord = { ...input, id: `e${shortId()}`, updatedAt: now() };
  c.events.unshift(ev);
  save();
  return ev;
}

export function setEventStatus(id: string, status: EventRecord["status"]) {
  const ev = content().events.find((e) => e.id === id);
  if (!ev) return null;
  ev.status = status; ev.updatedAt = now(); save();
  return ev;
}

export function deleteEvent(id: string) {
  const c = content();
  const i = c.events.findIndex((e) => e.id === id);
  if (i < 0) return false;
  c.events.splice(i, 1); save();
  return true;
}

/* ---------------- calendar days (EVT-01) ---------------- */

export function saveDate(input: Omit<CalendarDay, "id" | "updatedAt">, id?: string) {
  const c = content();
  const existing = id ? c.dates.find((d) => d.id === id) : undefined;
  if (existing) { Object.assign(existing, input, { updatedAt: now() }); save(); return existing; }
  const d: CalendarDay = { ...input, id: `d${shortId()}`, updatedAt: now() };
  c.dates.push(d);
  c.dates.sort((a, b) => a.date.localeCompare(b.date));
  save();
  return d;
}

export function deleteDate(id: string) {
  const c = content();
  const i = c.dates.findIndex((d) => d.id === id);
  if (i < 0) return false;
  c.dates.splice(i, 1); save();
  return true;
}

/* ---------------- reads for signed-in pages ---------------- */

/** Blantyre local time as YYYY-MM-DDTHH:mm. Only call after the request is known to be dynamic. */
export const localNow = localStamp;

export function upcomingEvents(now = localNow()) {
  return content().events.filter((e) => e.status === "published" && e.endTime >= now).sort((a, b) => a.date.localeCompare(b.date));
}

export function upcomingDates(includeMembers: boolean, now = localNow()) {
  const today = now.slice(0, 10);
  return content().dates
    .filter((d) => d.status === "published" && (includeMembers || d.audience === "public") && (d.endDate ?? d.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function latestNews(n = 3) {
  return content().news.filter((p) => p.status === "published").sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")).slice(0, n);
}
