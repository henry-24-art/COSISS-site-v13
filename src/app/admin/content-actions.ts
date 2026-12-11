"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "../../lib/auth/dal";
import { describeDevice, record } from "../../lib/auth/store";
import * as store from "../../lib/content/store";
import { DATE_KINDS, NEWS_CATEGORIES } from "../../lib/content/types";
import { bookingsForEvent } from "../../lib/data/db";

/** Content manager actions (CMS-04, CMS-11, CMS-12, CMS-18, EVT-07). Every one checks the permission on the server,
 *  validates, writes, records an audit entry and refreshes the cached public pages (CMS-20). */

export type FormState = { error?: string; field?: string; values?: Record<string, string> } | null;

async function who() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? "") };
}

function refresh() {
  updateTag("content");
  revalidatePath("/", "layout");
}

const values = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

function fail(fd: FormData, error: z.ZodError | string, field?: string): FormState {
  if (typeof error === "string") return { error, field, values: values(fd) };
  const i = error.issues[0];
  return { error: i.message, field: String(i.path[0] ?? ""), values: values(fd) };
}

/** An image chosen from the library, or a new upload in the same form. */
async function pickImage(fd: FormData, prefix: string, by: string): Promise<string | null | { error: string; field: string }> {
  const file = fd.get(`${prefix}File`);
  if (file instanceof File && file.size > 0) {
    const alt = String(fd.get(`${prefix}Alt`) ?? "").trim();
    if (alt.length < 3) return { error: "Describe the new image in a few words, for people who can't see it.", field: `${prefix}Alt` };
    try { return (await store.saveUpload(file, alt, by)).id; } catch (e) { return { error: (e as Error).message, field: `${prefix}File` }; }
  }
  const id = String(fd.get(prefix) ?? "");
  return id && store.mediaById(id) ? id : null;
}

/* ---------------- media ---------------- */

export async function uploadMediaAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("/admin/media", "media.manage");
  const file = fd.get("file");
  const alt = String(fd.get("alt") ?? "").trim();
  if (!(file instanceof File) || file.size === 0) return fail(fd, "Choose an image to upload.", "file");
  if (alt.length < 3) return fail(fd, "Describe the image in a few words, for people who can't see it.", "alt");
  try {
    const m = await store.saveUpload(file, alt, admin.name);
    if (fd.get("gallery") === "on") store.updateMedia(m.id, { alt, gallery: true, caption: String(fd.get("caption") ?? "").trim().slice(0, 200) });
    record({ userId: admin.id, who: admin.name, action: "media_uploaded", ...(await who()), detail: `${m.original} (${Math.round(m.bytes / 1024)} KB)` });
  } catch (e) {
    return fail(fd, (e as Error).message, "file");
  }
  refresh();
  redirect("/admin/media?done=uploaded");
}

export async function updateMediaAction(id: string, fd: FormData) {
  await requireAdmin("/admin/media", "media.manage");
  const alt = String(fd.get("alt") ?? "").trim();
  if (alt.length < 3) redirect(`/admin/media?error=alt&id=${id}`);
  const caption = String(fd.get("caption") ?? "").trim().slice(0, 200);
  store.updateMedia(id, { alt, caption, gallery: fd.get("gallery") === "on" });
  refresh();
  redirect("/admin/media?done=saved");
}

export async function deleteMediaAction(id: string) {
  const admin = await requireAdmin("/admin/media", "media.manage");
  if (store.mediaUsage(id).length) redirect(`/admin/media?error=in-use&id=${id}`);
  await store.deleteMedia(id);
  record({ userId: admin.id, who: admin.name, action: "content_deleted", ...(await who()), detail: `Image ${id}` });
  refresh();
  redirect("/admin/media?done=deleted");
}

/* ---------------- news ---------------- */

const newsSchema = z.object({
  title: z.string().trim().min(5, "Give the article a title of at least 5 characters.").max(140, "Keep the title under 140 characters."),
  category: z.enum(Object.keys(NEWS_CATEGORIES) as [keyof typeof NEWS_CATEGORIES]),
  excerpt: z.string().trim().min(10, "Write a one or two sentence summary.").max(300, "Keep the summary under 300 characters."),
  body: z.string().trim().min(20, "The article needs some text."),
});

export async function saveNewsAction(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("/admin/news", "news.manage");
  const parsed = newsSchema.safeParse(values(fd));
  if (!parsed.success) return fail(fd, parsed.error);
  const cover = await pickImage(fd, "cover", admin.name);
  if (cover && typeof cover === "object") return fail(fd, cover.error, cover.field);
  const status = fd.get("intent") === "publish" ? "published" : "draft";
  const post = store.saveNews({ ...parsed.data, coverId: cover, status, author: admin.name }, id ?? undefined);
  record({ userId: admin.id, who: admin.name, action: "content_saved", ...(await who()), detail: `News "${post.title}" (${status})` });
  refresh();
  redirect(`/admin/news?done=${status}`);
}

export async function deleteNewsAction(id: string) {
  const admin = await requireAdmin("/admin/news", "news.manage");
  store.deleteNews(id);
  record({ userId: admin.id, who: admin.name, action: "content_deleted", ...(await who()), detail: `News ${id}` });
  refresh();
  redirect("/admin/news?done=deleted");
}

/* ---------------- announcements ---------------- */

const announcementSchema = z.object({
  title: z.string().trim().min(3, "Give the announcement a short title.").max(120, "Keep the title under 120 characters."),
  body: z.string().trim().min(5, "Write the announcement.").max(1000, "Keep it under 1000 characters; post longer pieces as news."),
  audience: z.enum(["public", "members"]),
  expires: z.string().transform((v) => v || null).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a valid date, or leave it empty."),
});

export async function saveAnnouncementAction(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("/admin/announcements", "news.manage");
  const parsed = announcementSchema.safeParse(values(fd));
  if (!parsed.success) return fail(fd, parsed.error);
  const status = fd.get("intent") === "draft" ? "draft" : "published";
  const a = store.saveAnnouncement({ ...parsed.data, status, author: admin.name }, id ?? undefined);
  record({ userId: admin.id, who: admin.name, action: "content_saved", ...(await who()), detail: `Announcement "${a.title}" (${status})` });
  refresh();
  redirect(`/admin/announcements?done=${status}`);
}

export async function deleteAnnouncementAction(id: string) {
  const admin = await requireAdmin("/admin/announcements", "news.manage");
  store.deleteAnnouncement(id);
  record({ userId: admin.id, who: admin.name, action: "content_deleted", ...(await who()), detail: `Announcement ${id}` });
  refresh();
  redirect("/admin/announcements?done=deleted");
}

/* ---------------- events ---------------- */

const money = z.string().trim().transform((v) => (v === "" ? null : Number(v.replace(/[,\s]/g, "")))).refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 10_000_000), "Enter a whole amount in kwacha, or leave it empty for free.");
const eventSchema = z.object({
  title: z.string().trim().min(5, "Give the event a title of at least 5 characters.").max(120),
  summary: z.string().trim().min(10, "Write a one-line summary.").max(200, "Keep the summary under 200 characters."),
  description: z.string().trim().max(4000).default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose when it starts."),
  endTime: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose when it ends."),
  venue: z.string().trim().min(3, "Say where it is."),
  capacity: z.coerce.number().int("Capacity is a whole number.").min(1, "Capacity must be at least 1.").max(5000),
  priceMember: money, priceNonMember: money,
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the last day to register."),
  mode: z.enum(["register", "apply"]),
}).superRefine((v, ctx) => {
  if (v.endTime <= v.date) ctx.addIssue({ code: "custom", path: ["endTime"], message: "The end has to be after the start." });
  if (v.deadline > v.date.slice(0, 10)) ctx.addIssue({ code: "custom", path: ["deadline"], message: "Registration has to close on or before the day it starts." });
});

export async function saveEventAction(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("/admin/events", "events.manage");
  const parsed = eventSchema.safeParse(values(fd));
  if (!parsed.success) return fail(fd, parsed.error);
  const banner = await pickImage(fd, "banner", admin.name);
  if (banner && typeof banner === "object") return fail(fd, banner.error, banner.field);
  const status = fd.get("intent") === "publish" ? "published" : "draft";
  const ev = store.saveEvent({ ...parsed.data, membersOnly: fd.get("membersOnly") === "on", bannerId: banner, status }, id ?? undefined);
  record({ userId: admin.id, who: admin.name, action: "content_saved", ...(await who()), detail: `Event "${ev.title}" (${status})` });
  refresh();
  redirect(`/admin/events?done=${status}`);
}

export async function eventStatusAction(id: string, status: "published" | "draft" | "cancelled") {
  const admin = await requireAdmin("/admin/events", "events.manage");
  const ev = store.setEventStatus(id, status);
  if (ev) {
    if (status === "cancelled") for (const b of bookingsForEvent(id)) b.status = "cancelled"; // EVT-07: tickets become invalid
    record({ userId: admin.id, who: admin.name, action: "content_saved", ...(await who()), detail: `Event "${ev.title}" set to ${status}` });
  }
  refresh();
  redirect(`/admin/events/${id}?done=${status}`);
}

export async function deleteEventAction(id: string) {
  const admin = await requireAdmin("/admin/events", "events.manage");
  if (bookingsForEvent(id).length) redirect(`/admin/events/${id}?error=has-bookings`);
  store.deleteEvent(id);
  record({ userId: admin.id, who: admin.name, action: "content_deleted", ...(await who()), detail: `Event ${id}` });
  refresh();
  redirect("/admin/events?done=deleted");
}

/* ---------------- calendar days ---------------- */

const dateSchema = z.object({
  title: z.string().trim().min(3, "Name the date, for example \"End of semester exams\".").max(120),
  kind: z.enum(Object.keys(DATE_KINDS) as [keyof typeof DATE_KINDS]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the day."),
  endDate: z.string().transform((v) => v || null).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a valid last day."),
  note: z.string().trim().max(400).default(""),
  audience: z.enum(["public", "members"]),
}).superRefine((v, ctx) => {
  if (v.endDate && v.endDate < v.date) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The last day can't be before the first." });
});

export async function saveDateAction(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("/admin/calendar", "calendar.manage");
  const parsed = dateSchema.safeParse(values(fd));
  if (!parsed.success) return fail(fd, parsed.error);
  const status = fd.get("intent") === "draft" ? "draft" : "published";
  const d = store.saveDate({ ...parsed.data, status }, id ?? undefined);
  record({ userId: admin.id, who: admin.name, action: "content_saved", ...(await who()), detail: `Calendar "${d.title}" (${status})` });
  refresh();
  redirect(`/admin/calendar?done=${status}&m=${d.date.slice(0, 7)}`);
}

export async function deleteDateAction(id: string) {
  const admin = await requireAdmin("/admin/calendar", "calendar.manage");
  store.deleteDate(id);
  record({ userId: admin.id, who: admin.name, action: "content_deleted", ...(await who()), detail: `Calendar date ${id}` });
  refresh();
  redirect("/admin/calendar?done=deleted");
}
