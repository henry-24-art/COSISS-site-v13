/** Content the executive publishes from the admin console (PRD CMS-04, CMS-11, CMS-18, EVT-01, EVT-07).
 *  Client-safe: types and labels only. */

export const NEWS_CATEGORIES = { general: "General", events: "Events", opportunities: "Opportunities", seminars: "Seminars", jobs: "Job openings" } as const;
export type NewsCategory = keyof typeof NEWS_CATEGORIES;

export const DATE_KINDS = { academic: "Academic calendar", exam: "Exams", holiday: "Holiday or break", meeting: "Meeting", deadline: "Deadline", other: "Other" } as const;
export type DateKind = keyof typeof DATE_KINDS;

export type Audience = "public" | "members";
export type PublishState = "draft" | "published";

export type MediaItem = {
  id: string; alt: string; width: number; height: number; bytes: number;
  original: string; uploadedAt: string; uploadedBy: string;
  /** Shown in the public photo gallery, with an optional caption. */
  gallery?: boolean; caption?: string;
  /** Set when the files are in Vercel Blob rather than on the server's disk: the store's access and the two files' addresses. */
  blob?: { access: "public" | "private"; full: string; small: string };
};

/** A short notice from the publicity secretary. Shows until it expires (or for good when there is no end date). */
export type Announcement = {
  id: string; title: string; body: string; audience: Audience; status: PublishState;
  publishedAt: string | null; expires: string | null; updatedAt: string; author: string;
};

export type NewsPost = {
  id: string; slug: string; title: string; category: NewsCategory; excerpt: string; body: string;
  coverId: string | null; status: PublishState; publishedAt: string | null; updatedAt: string; author: string;
};

export type CalendarDay = {
  id: string; date: string; endDate: string | null; title: string; kind: DateKind; note: string;
  audience: Audience; status: PublishState; updatedAt: string;
};

/** URL of an uploaded image. Each upload is stored at two widths. */
export const mediaUrl = (id: string, size: "full" | "small" = "full") => `/media/${id}${size === "small" ? "-640" : ""}.webp`;

/** An uploaded image in the shape the site's photo frame takes (two widths, so phones load the small one). */
export function mediaPhoto(m: MediaItem, sizes = "100vw") {
  return {
    src: mediaUrl(m.id), srcSet: `${mediaUrl(m.id, "small")} ${Math.min(640, m.width)}w, ${mediaUrl(m.id)} ${m.width}w`,
    width: m.width, height: m.height, alt: m.alt, sizes,
  };
}
