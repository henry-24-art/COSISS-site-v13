import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/dal";
import { content } from "../../../lib/content/store";
import { NEWS_CATEGORIES } from "../../../lib/content/types";
import { dayTime } from "../../../lib/format";
import { DataTable, EmptyState, PageHeader, Pill, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";

/** News articles (CMS-04, CMS-11): drafts and published posts. Published posts appear on the homepage, at /news/<slug>
 *  and in the member portal. */
export default async function NewsAdmin({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdmin("/admin/news", "content.edit");
  const sp = await searchParams;
  const posts = [...content().news].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div className="space-y-8">
      {sp.done === "published" && <Notice tone="success" title="Published. It is on the homepage and in the member portal." />}
      {sp.done === "draft" && <Notice tone="info" title="Saved as a draft. Only staff can see it." />}
      {sp.done === "deleted" && <Notice tone="info" title="Article deleted." />}
      <PageHeader title="News" description="Write articles with a cover image. Save a draft first if you want someone to read it over."
        actions={<Link href="/admin/news/new" className={btn.gold}>New article</Link>} />
      {posts.length === 0 ? (
        <EmptyState title="No articles yet." action={<Link href="/admin/news/new" className={btn.outline}>Write the first article</Link>}>
          Until something is published, the homepage news section says that news is on its way.
        </EmptyState>
      ) : (
        <DataTable caption="News articles" head={["Title", "Category", "Status", "Last change", "Author"]} minWidth={760}>
          {posts.map((p) => (
            <tr key={p.id}>
              <td className="p-3"><Link href={`/admin/news/${p.id}`} className="font-semibold text-primary hover:underline">{p.title}</Link></td>
              <td className="p-3">{NEWS_CATEGORIES[p.category]}</td>
              <td className="p-3">{p.status === "published" ? <Pill tone="green">Published</Pill> : <Pill>Draft</Pill>}</td>
              <td className="whitespace-nowrap p-3">{dayTime(p.updatedAt)}</td>
              <td className="p-3">{p.author}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </div>
  );
}
