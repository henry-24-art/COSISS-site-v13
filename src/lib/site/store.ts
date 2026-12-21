import "server-only";
import { content } from "../content/store";
import { scheduleSave } from "../data/persist";
import { localStamp } from "../format";
import { DEFAULT_SITE, withDefaults, type SiteDoc } from "./schema";

/** The website builder's state, kept inside the "content" document (lib/content/store.ts) so it saves to disk or
 *  Redis with everything else. The draft is what the builder edits and previews; `published` is what visitors see.
 *  Publishing copies the draft over and keeps the copy it replaced in `history`, so any version can be brought back. */

export type SiteVersion = { id: string; at: string; by: string; note: string; doc: SiteDoc };
export type SiteState = {
  draft: SiteDoc; published: SiteDoc;
  draftUpdatedAt: string | null; draftUpdatedBy: string | null;
  publishedAt: string | null; publishedBy: string | null; publishedNote: string;
  history: SiteVersion[];
};

const KEEP = 20;

function state(): SiteState {
  const c = content();
  const raw = (c.site ?? {}) as Partial<SiteState>;
  // Normalise once and keep the same object, so later changes are saved.
  if (!(c.site && (c.site as { __ok?: boolean }).__ok)) {
    const s: SiteState & { __ok?: boolean } = {
      draft: withDefaults(raw.draft ?? raw.published ?? DEFAULT_SITE),
      published: withDefaults(raw.published ?? DEFAULT_SITE),
      draftUpdatedAt: raw.draftUpdatedAt ?? null, draftUpdatedBy: raw.draftUpdatedBy ?? null,
      publishedAt: raw.publishedAt ?? null, publishedBy: raw.publishedBy ?? null, publishedNote: raw.publishedNote ?? "",
      history: Array.isArray(raw.history) ? raw.history.slice(0, KEEP).map((v) => ({ ...v, doc: withDefaults(v.doc) })) : [],
    };
    Object.defineProperty(s, "__ok", { value: true, enumerable: false });
    c.site = s;
  }
  return c.site as SiteState;
}

const same = (a: SiteDoc, b: SiteDoc) => JSON.stringify(a) === JSON.stringify(b);

export function siteState() {
  const s = state();
  return { ...s, dirty: !same(s.draft, s.published) };
}

export function saveDraft(doc: SiteDoc, by: string) {
  const s = state();
  s.draft = doc; s.draftUpdatedAt = localStamp(); s.draftUpdatedBy = by;
  scheduleSave();
  return siteState();
}

export function publish(by: string, note: string) {
  const s = state();
  if (s.publishedAt || !same(s.published, DEFAULT_SITE)) {
    s.history.unshift({ id: `v${Date.now().toString(36)}`, at: s.publishedAt ?? localStamp(), by: s.publishedBy ?? "Original site", note: s.publishedNote, doc: s.published });
  }
  s.history = s.history.slice(0, KEEP);
  s.published = structuredClone(s.draft);
  // The note describes the version now live; it moves to history with it when the next one is published.
  s.publishedAt = localStamp(); s.publishedBy = by; s.publishedNote = note;
  scheduleSave();
  return siteState();
}

/** Throws the draft away: the builder starts again from what is live. */
export function discardDraft(by: string) {
  const s = state();
  s.draft = structuredClone(s.published); s.draftUpdatedAt = localStamp(); s.draftUpdatedBy = by;
  scheduleSave();
  return siteState();
}

/** Loads an older version (or the original design) into the draft. Nothing changes on the site until it's published. */
export function restoreToDraft(versionId: string, by: string) {
  const s = state();
  const doc = versionId === "original" ? DEFAULT_SITE : s.history.find((v) => v.id === versionId)?.doc;
  if (!doc) return null;
  s.draft = structuredClone(doc); s.draftUpdatedAt = localStamp(); s.draftUpdatedBy = by;
  scheduleSave();
  return siteState();
}

export const publishedSiteDoc = () => state().published;
export const draftSiteDoc = () => state().draft;
