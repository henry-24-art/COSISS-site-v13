"use server";

import { headers } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "../../lib/auth/dal";
import { describeDevice, record } from "../../lib/auth/store";
import * as content from "../../lib/content/store";
import { siteSchema, type SiteDoc } from "../../lib/site/schema";
import * as site from "../../lib/site/store";
import type { MediaItem } from "../../lib/content/types";

/** Website builder actions. Each one checks "content.edit" on the server (only Admin and Super admin hold it),
 *  validates the whole document with the same schema the editor uses, and writes. Publishing refreshes the cached
 *  public pages and is written to the audit log; draft autosaves are not, or the log would fill with keystrokes. */

export type BuilderStatus = {
  dirty: boolean; draftUpdatedAt: string | null; publishedAt: string | null; publishedBy: string | null; publishedNote: string;
  history: { id: string; at: string; by: string; note: string }[];
};
export type SaveResult = ({ ok: true; status: BuilderStatus; doc?: SiteDoc }) | { ok: false; error: string; path?: string };

async function who() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: describeDevice(h.get("user-agent") ?? "") };
}

const status = (s: ReturnType<typeof site.siteState>): BuilderStatus => ({
  dirty: s.dirty, draftUpdatedAt: s.draftUpdatedAt, publishedAt: s.publishedAt, publishedBy: s.publishedBy, publishedNote: s.publishedNote,
  history: s.history.map(({ id, at, by, note }) => ({ id, at, by, note })),
});

export async function saveDraftAction(doc: unknown): Promise<SaveResult> {
  const admin = await requireAdmin("/builder", "content.edit");
  const parsed = siteSchema.safeParse(doc);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: i.message, path: i.path.join(".") };
  }
  return { ok: true, status: status(site.saveDraft(parsed.data, admin.name)) };
}

export async function publishAction(doc: unknown, note: string): Promise<SaveResult> {
  const admin = await requireAdmin("/builder", "content.edit");
  const parsed = siteSchema.safeParse(doc);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: i.message, path: i.path.join(".") };
  }
  site.saveDraft(parsed.data, admin.name);
  const s = site.publish(admin.name, String(note ?? "").trim().slice(0, 140));
  record({ userId: admin.id, who: admin.name, action: "site_published", ...(await who()), detail: s.publishedNote || undefined });
  updateTag("content");
  revalidatePath("/", "layout");
  return { ok: true, status: status(s) };
}

export async function discardDraftAction(): Promise<SaveResult> {
  const admin = await requireAdmin("/builder", "content.edit");
  const s = site.discardDraft(admin.name);
  record({ userId: admin.id, who: admin.name, action: "site_draft_discarded", ...(await who()) });
  return { ok: true, status: status(s), doc: s.draft };
}

export async function restoreVersionAction(id: string): Promise<SaveResult> {
  const admin = await requireAdmin("/builder", "content.edit");
  const s = site.restoreToDraft(String(id), admin.name);
  if (!s) return { ok: false, error: "That version is no longer kept." };
  record({ userId: admin.id, who: admin.name, action: "site_version_restored", ...(await who()), detail: id });
  return { ok: true, status: status(s), doc: s.draft };
}

/** Upload straight from the builder's picture picker. Same checks as the picture library (real image, metadata
 *  stripped, two WebP sizes); the picture then shows in the library too. */
export async function builderUploadAction(fd: FormData): Promise<{ ok: true; item: MediaItem } | { ok: false; error: string }> {
  const admin = await requireAdmin("/builder", "content.edit");
  const file = fd.get("file");
  const alt = String(fd.get("alt") ?? "").trim();
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image to upload." };
  if (alt.length < 3) return { ok: false, error: "Describe the picture in a few words, for people who can't see it." };
  try {
    const item = await content.saveUpload(file, alt.slice(0, 200), admin.name);
    record({ userId: admin.id, who: admin.name, action: "media_uploaded", ...(await who()), detail: `${item.original} (${Math.round(item.bytes / 1024)} KB), from the website builder` });
    return { ok: true, item };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
