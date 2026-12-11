import { readMedia } from "../../../lib/content/store";
import { syncFromRemote } from "../../../lib/data/persist";

/** Serves uploaded images, from Vercel Blob or the content folder. Only names the uploader made (m + 12 hex,
 *  optional -640) pass, so a request can't reach anything else. A file never changes once saved, so browsers and the
 *  CDN may keep it for a year. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^m[0-9a-f]{12}(-640)?\.webp$/.test(file)) return new Response("Not found", { status: 404 });
  await syncFromRemote();
  const body = await readMedia(file);
  if (!body) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(body as BodyInit, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
