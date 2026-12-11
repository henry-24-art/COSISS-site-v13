import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { MEDIA_DIR } from "../../../lib/content/store";

/** Serves uploaded images from the content folder. Only names the uploader made (m + 12 hex, optional -640) pass,
 *  so a request can't reach outside the media folder. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^m[0-9a-f]{12}(-640)?\.webp$/.test(file)) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(join(MEDIA_DIR, file));
    return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
