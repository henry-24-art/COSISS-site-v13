import "server-only";
import { mkdirSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { del, get, put } from "@vercel/blob";
import { DATA_DIR, loadJson, registerSaver, scheduleSave } from "../data/persist";
import type { EventRecord } from "../auth/user";
import { localStamp } from "../format";
import type { Announcement, CalendarDay, MediaItem, NewsPost } from "./types";

/** Content store for news, announcements, events, calendar days and the media library.
 *  The text is one document saved with the other records (lib/data/persist.ts: a JSON file under CONTENT_DIR, or
 *  Redis on Vercel). Images go to Vercel Blob when a Blob store is connected, otherwise to CONTENT_DIR/media.
 *  It starts empty: nothing appears on the site or in the portal until an admin publishes it. */

/** `site` is the website builder's state (lib/site/store.ts): kept here so it saves and syncs with the rest of the content. */
type Content = { news: NewsPost[]; announcements: Announcement[]; events: EventRecord[]; dates: CalendarDay[]; media: MediaItem[]; site?: unknown };

export const MEDIA_DIR = join(DATA_DIR, "media");
/** Connecting a Blob store in Vercel sets BLOB_STORE_ID (sign-in is automatic there); elsewhere a read-write token works. */
export const BLOB = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

const g = globalThis as unknown as { __cosissContent?: Content };

const normalise = (raw: Partial<Content> | null): Content => ({
  news: raw?.news ?? [], announcements: raw?.announcements ?? [], events: raw?.events ?? [], dates: raw?.dates ?? [], media: raw?.media ?? [], site: raw?.site,
});

export function content(): Content {
  return (g.__cosissContent ??= normalise(loadJson<Partial<Content>>("content")));
}
// Another server instance saved newer content: take it in place, so every module keeps the same object.
registerSaver("content", () => content(), (v) => { Object.assign(content(), normalise(v as Partial<Content>)); });

const save = scheduleSave;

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

const blobPath = (file: string) => `media/${file}`;
const g2 = globalThis as unknown as { __cosissBlobAccess?: "public" | "private" };

/** A Blob store is either public or private, chosen when it is made. Try public first and remember what worked. */
async function putBlob(full: [string, Buffer], small: [string, Buffer]): Promise<NonNullable<MediaItem["blob"]>> {
  const order: ("public" | "private")[] = g2.__cosissBlobAccess === "private" ? ["private", "public"] : ["public", "private"];
  let first: unknown;
  for (const access of order) {
    try {
      const opts = { access, contentType: "image/webp", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 31536000 };
      const a = await put(blobPath(full[0]), full[1], opts);
      const b = await put(blobPath(small[0]), small[1], opts);
      g2.__cosissBlobAccess = access;
      return { access, full: a.url, small: b.url };
    } catch (e) { first ??= e; }
  }
  console.error("[media] Could not save the image to Vercel Blob:", first);
  throw new Error("The image could not be saved to image storage. Try again in a minute; if it keeps failing, check the Blob store in Vercel.");
}

/** Checks the bytes really are an image, strips metadata, and stores a 1600px and a 640px WebP. */
export async function saveUpload(file: File, alt: string, by: string): Promise<MediaItem> {
  if (file.size > MAX_UPLOAD) throw new Error("That image is larger than 8 MB.");
  if (!BLOB && process.env.VERCEL) throw new Error("Image storage isn't set up yet. In Vercel, open this project's Storage tab, add a Blob store, then redeploy.");
  const buf = Buffer.from(await file.arrayBuffer());
  const meta = await sharp(buf).metadata().catch(() => null);
  if (!meta?.format || !ALLOWED.has(meta.format)) throw new Error("Upload a JPG, PNG, WebP or AVIF image.");
  const id = `m${shortId()}`;
  const full = await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const small = await sharp(buf).rotate().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
  const files: [string, Buffer][] = [[`${id}.webp`, full.data], [`${id}-640.webp`, small]];
  let blob: MediaItem["blob"];
  if (BLOB) blob = await putBlob(files[0], files[1]);
  else {
    mkdirSync(MEDIA_DIR, { recursive: true });
    for (const [name, body] of files) writeFileSync(join(MEDIA_DIR, name), body);
  }
  const item: MediaItem = { id, alt, width: full.info.width, height: full.info.height, bytes: full.info.size, original: file.name.slice(0, 120), uploadedAt: now(), uploadedBy: by, ...(blob && { blob }) };
  content().media.unshift(item);
  save();
  return item;
}

/** The bytes of one stored image file ("m…webp" or "m…-640.webp"), wherever it was saved, or null. */
export async function readMedia(file: string): Promise<ReadableStream<Uint8Array> | Uint8Array | null> {
  const id = file.replace(/(-640)?\.webp$/, "");
  const item = content().media.find((m) => m.id === id);
  if (item?.blob) {
    const res = await get(file.endsWith("-640.webp") ? item.blob.small : item.blob.full, { access: item.blob.access }).catch((e) => { console.error("[media] Could not read from Vercel Blob:", e); return null; });
    return res && res.statusCode === 200 ? res.stream : null;
  }
  try { return new Uint8Array(await readFile(join(MEDIA_DIR, file))); } catch { return null; }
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
    ...(c.site && JSON.stringify(c.site).includes(`"media":"${id}"`) ? ["Website builder: a page picture (live, draft or a saved version)"] : []),
  ];
}

export async function deleteMedia(id: string) {
  const c = content();
  const i = c.media.findIndex((x) => x.id === id);
  if (i < 0) return false;
  const [item] = c.media.splice(i, 1);
  save();
  if (item.blob) await del([item.blob.full, item.blob.small]).catch((e) => console.error("[media] Could not delete from Vercel Blob:", e));
  else for (const f of [`${id}.webp`, `${id}-640.webp`]) { const p = join(MEDIA_DIR, f); if (existsSync(p)) unlinkSync(p); }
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
