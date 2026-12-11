import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/dal";
import { content, localNow } from "../../../lib/content/store";
import { day, dayTime } from "../../../lib/format";
import { DataTable, PageHeader, Panel, Pill } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { AnnouncementForm } from "../../../components/admin/content-forms";
import { deleteAnnouncementAction, saveAnnouncementAction } from "../content-actions";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

/** Announcements: short notices for members, or for everyone on the website. Posted by the publicity secretary. */
export default async function AnnouncementsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin("/admin/announcements", "news.manage");
  const sp = await searchParams;
  const today = localNow().slice(0, 10);
  const all = [...content().announcements].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const editing = typeof sp.edit === "string" ? all.find((a) => a.id === sp.edit) : undefined;
  const state = (a: (typeof all)[number]) =>
    a.status === "draft" ? <Pill>Draft</Pill> : a.expires && a.expires < today ? <Pill tone="slate">Ended</Pill> : <Pill tone="green">Showing</Pill>;
  return (
    <div className="space-y-10">
      {sp.done === "published" && <Notice tone="success" title="Posted. Members see it on their dashboard." />}
      {sp.done === "draft" && <Notice tone="info" title="Saved as a draft. Only staff can see it." />}
      {sp.done === "deleted" && <Notice tone="info" title="Announcement removed." />}
      <PageHeader title="Announcements" description="Short notices: a venue change, a deadline, a call for volunteers. Longer stories go under News." />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="Posted">
          <DataTable caption="Announcements" head={["Title", "Who sees it", "Status", ""]} minWidth={500}
            empty={all.length === 0 ? <p className="py-6 text-sm text-muted-foreground">Nothing posted yet.</p> : undefined}>
            {all.map((a) => (
              <tr key={a.id}>
                <td className="p-3"><span className="font-semibold">{a.title}</span><span className="block max-w-[13rem] truncate text-xs text-muted-foreground">{a.body}</span></td>
                <td className="whitespace-nowrap p-3">{a.audience === "public" ? "Everyone" : "Members"}</td>
                <td className="p-3">{state(a)}<span className="block whitespace-nowrap text-xs text-muted-foreground">{a.publishedAt ? `Posted ${dayTime(a.publishedAt)}` : "Not posted yet"}</span>{a.expires && <span className="block text-xs text-muted-foreground">Until {day(a.expires)}</span>}</td>
                <td className="p-3"><div className="flex flex-col items-end gap-1.5 text-sm font-semibold">
                  <Link href={`/admin/announcements?edit=${a.id}`} className="text-primary hover:underline">Edit</Link>
                  <form action={deleteAnnouncementAction.bind(null, a.id)}><button className="text-destructive hover:underline">Remove</button></form>
                </div></td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <Panel title={editing ? "Edit announcement" : "New announcement"} action={editing && <Link href="/admin/announcements" className="text-sm font-semibold text-primary hover:underline">Write a new one</Link>}>
          <AnnouncementForm key={editing?.id ?? "new"} action={saveAnnouncementAction.bind(null, editing?.id ?? null)} item={editing} />
        </Panel>
      </div>
    </div>
  );
}
