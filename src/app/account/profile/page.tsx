import { KeyRound } from "lucide-react";
import { requireUser } from "../../../lib/auth/dal";
import { profileGaps, userById } from "../../../lib/demo/db";
import { day } from "../../../lib/format";
import { PageHeader, Panel, btn } from "../../../components/dash/ui";
import { Notice } from "../../../components/portal/notice";
import { ProfileForm } from "../../../components/portal/profile-form";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

export default async function ProfilePage({ searchParams }: { searchParams: SP }) {
  const me = await requireUser("/account/profile");
  const sp = await searchParams;
  const u = userById(me.id)!;
  const gaps = profileGaps(u);
  const done = 7 - gaps.length;
  return (
    <div className="space-y-6">
      {sp.from === "apply" && gaps.length > 0 && <Notice tone="warning" title="Finish your profile to apply for membership">Still missing: {gaps.join(", ")}.</Notice>}
      <PageHeader eyebrow="Account" title="Your profile" description="The society uses these details for your membership card and records." />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Panel title="Personal details">
          <div className="mb-5">
            <div className="flex justify-between text-sm"><span className="font-semibold">Profile {gaps.length ? "progress" : "complete"}</span><span className="tabular-nums text-muted-foreground">{done} of 7</span></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface" aria-hidden="true"><div className="dash-bar h-full rounded-full bg-accent" style={{ width: `${(done / 7) * 100}%` }} /></div>
          </div>
          <ProfileForm applyAfter={sp.from === "apply"} initial={{
            name: u.name, phone: u.phone, programme: u.programme, department: u.department || "ICT",
            studentStatus: u.studentStatus ?? "student", yearOfStudy: u.yearOfStudy ? String(u.yearOfStudy) : "", academicYear: u.academicYear ?? "",
          }} />
        </Panel>
        <div className="space-y-5">
          <Panel title="Sign-in details">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-muted-foreground">Username</dt><dd className="font-semibold">{u.username}</dd></div>
              <div><dt className="text-muted-foreground">Registration number</dt><dd className="font-mono font-semibold">{u.regNo ?? "None"}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="font-semibold">{u.email} {u.emailVerified ? "(verified)" : "(not verified)"}</dd></div>
              <div><dt className="text-muted-foreground">Account created</dt><dd className="font-semibold">{day(u.createdAt)}</dd></div>
            </dl>
          </Panel>
          <Panel title="Password">
            <p className="text-sm text-muted-foreground">Changing your password or email needs your current password and signs out your other devices.</p>
            <button type="button" disabled title="Arrives with the API" className={`${btn.outline} mt-3`}><KeyRound className="size-4" aria-hidden="true" /> Change password (soon)</button>
          </Panel>
        </div>
      </div>
    </div>
  );
}
