import { redirect } from "next/navigation";
import { BookOpen, FileBadge, Lightbulb, Users, Vote } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { isLocked, userById } from "../../../lib/demo/db";
import { PageHeader, Pill } from "../../../components/dash/ui";

/** Member-only area. The access guard (REN-04) sends pending, grace and lapsed members to their invoices instead.
 *  The features themselves are Phase 2; this page shows what membership opens. */
export default async function BenefitsPage() {
  const me = await requireUser("/account/benefits");
  const u = userById(me.id)!;
  if (isLocked(u.membership.state)) redirect("/account/invoices?unlock=benefits");
  const items = [
    { Icon: BookOpen, title: "Member resources", body: "Past papers, slides and links shared by the society.", when: "Phase 2" },
    { Icon: Lightbulb, title: "Submit an innovation", body: "Show a project you built; approved ones appear on the website.", when: "Phase 2" },
    { Icon: Users, title: "COSISS Connect mentorship", body: "Ask for a mentor or offer to be one.", when: "Phase 2" },
    { Icon: Vote, title: "Elections", body: "Nominate and vote for the executive. Next election: 2028.", when: "2028" },
    { Icon: FileBadge, title: "Certificates and ID card", body: "Download your membership certificate and ID card as PDF.", when: "Phase 2" },
  ];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Membership" title="Member benefits" description="Your membership is active, so everything here is open to you." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ Icon, title, body, when }) => (
          <li key={title} className="rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between"><Icon className="size-6 text-primary" aria-hidden="true" /><Pill tone="blue">Coming: {when}</Pill></div>
            <h2 className="mt-4 font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
