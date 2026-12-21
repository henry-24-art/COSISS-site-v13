import { PHOTOS, type StandInPhoto } from "../home-content";
import { mediaPhoto, type MediaItem } from "../content/types";
import type { SiteImage } from "./schema";

/** A builder picture as the site's photo frame takes it: an uploaded library picture, or one of the stand-ins. */
export function sitePhoto(img: SiteImage | undefined, media: Record<string, MediaItem>, sizes: string): StandInPhoto | null {
  if (!img) return null;
  if (img.media && media[img.media]) return mediaPhoto(media[img.media], sizes);
  if (img.stock && PHOTOS[img.stock]) return { ...PHOTOS[img.stock], sizes };
  return null;
}
