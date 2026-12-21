import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "../../lib/auth/dal";
import { content } from "../../lib/content/store";
import { syncFromRemote } from "../../lib/data/persist";
import { siteState } from "../../lib/site/store";
import { SiteBuilder } from "../../components/site/builder/site-builder";

/** The website builder, full screen (outside the staff portal's frame). Needs "Edit website pages and theme". */
export const instant = false;
export const metadata: Metadata = { title: "Website builder | COSISS", robots: { index: false, follow: false } };

export default function BuilderPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 grid place-items-center bg-[#111214] text-sm font-semibold text-white/70">Opening the website builder…</div>}>
      <Builder />
    </Suspense>
  );
}

async function Builder() {
  const user = await requireAdmin("/builder", "content.edit");
  await syncFromRemote();
  const s = siteState();
  return (
    <SiteBuilder
      initial={s.draft}
      userName={user.name}
      media={content().media}
      status={{
        dirty: s.dirty, draftUpdatedAt: s.draftUpdatedAt, publishedAt: s.publishedAt, publishedBy: s.publishedBy, publishedNote: s.publishedNote,
        history: s.history.map(({ id, at, by, note }) => ({ id, at, by, note })),
      }}
    />
  );
}
