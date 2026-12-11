import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/dal";
import { content, mediaUsage } from "../../../lib/content/store";
import { mediaUrl } from "../../../lib/content/types";
import { day } from "../../../lib/format";
import { EmptyState, PageHeader, Panel, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { UploadForm } from "../../../components/admin/content-forms";
import { deleteMediaAction, updateMediaAction, uploadMediaAction } from "../content-actions";

type SP = Promise<{ done?: string; error?: string; id?: string }>;

/** Media library (CMS-12, CMS-18): upload once, reuse anywhere. Every image needs a description. Images in use
 *  can't be deleted. */
export default async function MediaAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/media", "media.manage");
  const sp = await searchParams;
  const media = content().media;
  const inUse = sp.error === "in-use" && sp.id ? mediaUsage(sp.id) : [];
  return (
    <div className="space-y-10">
      {sp.done === "uploaded" && <Notice tone="success" title="Image uploaded and resized for the web." />}
      {sp.done === "saved" && <Notice tone="success" title="Saved." />}
      {sp.done === "deleted" && <Notice tone="info" title="Image deleted." />}
      {sp.error === "alt" && <Notice tone="warning" title="A description needs at least 3 characters." />}
      {inUse.length > 0 && <Notice tone="warning" title="That image is in use, so it wasn't deleted.">Used by: {inUse.join("; ")}. Pick another image there first.</Notice>}
      <PageHeader title="Pictures and gallery" description="Upload photos once and use them in news and events. Tick the gallery box to show a picture on the website's gallery page." actions={<Link href="/gallery" className={btn.outline}>View the gallery</Link>} />
      <Panel title="Upload an image"><UploadForm action={uploadMediaAction} /></Panel>
      <Panel title={`Library, ${media.length} ${media.length === 1 ? "image" : "images"}`}>
        {media.length === 0 ? <EmptyState title="No images yet.">Uploaded images appear here and can be picked from the news and event forms.</EmptyState> : (
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {media.map((m) => {
              const used = mediaUsage(m.id);
              return (
                <li key={m.id}>
                  <a href={mediaUrl(m.id)} target="_blank" rel="noreferrer" data-nowave className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrl(m.id, "small")} alt={m.alt} width={m.width} height={m.height} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  </a>
                  <p className="mt-2 text-xs text-muted-foreground">{m.width} by {m.height}, {Math.round(m.bytes / 1024)} KB. Added {day(m.uploadedAt)} by {m.uploadedBy}.</p>
                  <p className="text-xs text-muted-foreground">{used.length ? `Used by ${used.join("; ")}` : m.gallery ? "In the gallery" : "Not used yet"}</p>
                  <form action={updateMediaAction.bind(null, m.id)} className="mt-3 space-y-2">
                    <label htmlFor={`alt-${m.id}`} className="block text-xs font-semibold">Description</label>
                    <input id={`alt-${m.id}`} name="alt" defaultValue={m.alt} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" />
                    <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="gallery" defaultChecked={!!m.gallery} className="size-4 accent-[#d4a62a]" /> In the photo gallery</label>
                    <label htmlFor={`cap-${m.id}`} className="sr-only">Gallery caption</label>
                    <input id={`cap-${m.id}`} name="caption" defaultValue={m.caption ?? ""} placeholder="Gallery caption (optional)" className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" />
                    <button className={`${btn.outline} h-9 px-3`}>Save</button>
                  </form>
                  {used.length === 0 && !m.gallery && <form action={deleteMediaAction.bind(null, m.id)} className="mt-1"><button className="text-sm font-semibold text-destructive hover:underline">Delete image</button></form>}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
