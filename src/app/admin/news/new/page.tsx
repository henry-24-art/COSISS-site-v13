import { requireAdmin } from "../../../../lib/auth/dal";
import { content } from "../../../../lib/content/store";
import { PageHeader } from "../../../../components/dash/ui";
import { NewsForm } from "../../../../components/admin/content-forms";
import { saveNewsAction } from "../../content-actions";

export default async function NewArticle() {
  await requireAdmin("/admin/news/new", "content.edit");
  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader crumbs={[{ href: "/admin/news", label: "News" }]} title="New article" />
      <NewsForm action={saveNewsAction.bind(null, null)} media={content().media} />
    </div>
  );
}
