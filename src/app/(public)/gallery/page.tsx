import type { Metadata } from "next";
import { publishedContent } from "../../../lib/content/public";
import { mediaPhoto } from "../../../lib/content/types";
import { StandInImage } from "../../../components/shared/image-placeholder";

export const metadata: Metadata = { title: "Gallery | COSISS", description: "Photos from COSISS events at MUBAS." };

/** Photo gallery: pictures the publicity secretary marks for the gallery in the admin console. */
export default async function GalleryPage() {
  const { gallery } = await publishedContent();
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 lg:px-10 lg:pt-40">
      <h1 className="display text-[clamp(3rem,8vw,6rem)]">Gallery</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">Workshops, talks, the hackathon and everything between.</p>
      {gallery.length === 0 ? (
        <p className="display mt-14 max-w-xl border-t border-foreground pt-8 text-[clamp(1.6rem,3vw,2.4rem)] leading-tight">Photos will appear here after our next event.</p>
      ) : (
        <ul className="mt-14 columns-1 gap-6 sm:columns-2 lg:columns-3">
          {gallery.map((m) => (
            <li key={m.id} className="mb-6 break-inside-avoid">
              <figure>
                <StandInImage photo={mediaPhoto(m, "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")} aspect="" rounded="rounded-none" />
                {m.caption && <figcaption className="mt-2 text-sm text-muted-foreground">{m.caption}</figcaption>}
              </figure>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
