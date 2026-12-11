import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/dal";
import { content } from "../../../../lib/content/store";
import { PageHeader, btn } from "../../../../components/dash/ui";
import { PageSkeleton } from "../../../../components/portal/skeleton";
import { NewsForm } from "../../../../components/admin/content-forms";
import { deleteNewsAction, saveNewsAction } from "../../content-actions";

type Props = { params: Promise<{ id: string }> };
export default function EditArticle(props: Props) {
  return <Suspense fallback={<PageSkeleton />}><Edit {...props} /></Suspense>;
}

async function Edit({ params }: Props) {
  await requireAdmin("/admin/news", "content.edit");
  const { id } = await params;
  const post = content().news.find((p) => p.id === id);
  if (!post) notFound();
  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader crumbs={[{ href: "/admin/news", label: "News" }]} title="Edit article"
        actions={<>
          {post.status === "published" && <Link href={`/news/${post.slug}`} className={btn.outline}>View on the website</Link>}
          <form action={deleteNewsAction.bind(null, post.id)}><button className={btn.outline}>Delete</button></form>
        </>} />
      <NewsForm action={saveNewsAction.bind(null, post.id)} media={content().media} post={post} />
    </div>
  );
}
