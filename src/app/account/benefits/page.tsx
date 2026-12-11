import { redirect } from "next/navigation";
import { requireUser } from "../../../lib/auth/dal";
import { isLocked, userById } from "../../../lib/data/db";
import { PageHeader } from "../../../components/dash/ui";

/** Member-only area. The access guard (REN-04) sends pending, grace and lapsed members to their invoices instead.
 *  Several features arrive in Phase 2; the list says which are open now. */
export default async function BenefitsPage() {
  const me = await requireUser("/account/benefits");
  const u = userById(me.id)!;
  if (isLocked(u.membership.state)) redirect("/account/invoices?unlock=benefits");
  const items = [
    { title: "Member prices", body: "Every event you book is charged at the member price.", open: true },
    { title: "Members-only events", body: "Workshops and sessions marked members only can be booked from Events.", open: true },
    { title: "Member resources", body: "Past papers, slides and links shared by the society.", open: false },
    { title: "Submit an innovation", body: "Show a project you built. Approved ones appear on the website.", open: false },
    { title: "COSISS Connect mentorship", body: "Ask for a mentor or offer to be one.", open: false },
    { title: "Certificates and ID card", body: "Download your membership certificate and ID card as PDF.", open: false },
  ];
  return (
    <div className="space-y-8">
      <PageHeader title="Member benefits" description="What your membership includes, and what the team is still building." />
      <ul className="divide-y border-b">
        {items.map(({ title, body, open }) => (
          <li key={title} className="grid gap-1 py-4 sm:grid-cols-[16rem_1fr_auto] sm:items-baseline sm:gap-6">
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{body}</p>
            <p className={`text-sm font-semibold ${open ? "text-primary" : "text-muted-foreground"}`}>{open ? "Open to you" : "Being built"}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
