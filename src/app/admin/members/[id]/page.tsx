import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/dal";
import { ROLE_LABEL } from "../../../../lib/auth/permissions";
import { ACTION_LABEL, store } from "../../../../lib/auth/store";
import { bookingsFor, eventById, invoicesFor, outstandingFor, paymentsFor, userById } from "../../../../lib/demo/db";
import { day, dayTime, mwk } from "../../../../lib/format";
import { DataTable, PageHeader, Panel, PayStatus, Pill, Tabs } from "../../../../components/dash/ui";
import { MembershipCard } from "../../../../components/portal/membership-card";
import { StatusBadge } from "../../../../components/portal/status-badge";
import { PageSkeleton } from "../../../../components/portal/skeleton";
import { InvoiceStatus } from "../../../../components/dash/invoice-status";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };

export default function MemberDetail(props: Props) {
  return <Suspense fallback={<PageSkeleton />}><Detail {...props} /></Suspense>;
}

/** One member, with tabs (TRD 22.1): Profile | Invoices | Events | Activity. Tabs are links, so they survive a refresh. */
async function Detail({ params, searchParams }: Props) {
  const admin = await requireAdmin("/admin/members", "members.view");
  const { id } = await params;
  const { tab = "profile" } = await searchParams;
  const u = userById(id);
  if (!u) notFound();
  const invoices = invoicesFor(u.id);
  const payments = paymentsFor(u.id);
  const bookings = bookingsFor(u.id);
  const activity = store.audit.filter((a) => a.userId === u.id);
  const owing = outstandingFor(u.id);
  const base = `/admin/members/${u.id}`;

  return (
    <div className="space-y-6">
      <PageHeader crumbs={[{ href: "/admin/members", label: "Member register" }]} title={u.name}
        description={`${u.programme || "Programme not set"}${u.yearOfStudy ? `, year ${u.yearOfStudy}` : ""}. ${owing.length ? `Owes ${mwk(owing.reduce((s, i) => s + i.amount, 0))}.` : "Nothing outstanding."}`}
        actions={<div className="flex items-center gap-2"><StatusBadge state={u.membership.state} />{u.ban && <Pill tone="red">Suspended</Pill>}</div>} />
      <Tabs base={base} current={tab} tabs={[
        { id: "profile", label: "Profile" }, { id: "invoices", label: "Invoices and payments", count: invoices.length },
        { id: "events", label: "Events", count: bookings.length }, ...(admin.permissions.includes("audit.view") ? [{ id: "activity", label: "Activity", count: activity.length }] : []),
      ]} />

      {tab === "profile" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
          <Panel title="Details">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[["Registration number", u.regNo ?? "None"], ["Username", u.username], ["Email", `${u.email}${u.emailVerified ? "" : " (not verified)"}`], ["Phone", u.phone || "Not given"],
                ["Department", u.department || "Not given"], ["Academic year", u.academicYear ?? "Not given"], ["Member number", u.membership.number ?? "None yet"],
                ["Year joined", String(u.membership.since ?? "Not yet")], ["Graduated", u.graduationYear ? String(u.graduationYear) : "No"], ["Roles", u.roles.map((r) => ROLE_LABEL[r]).join(", ")],
                ["Account created", day(u.createdAt)], ["Suspension", u.ban ? `${u.ban.reason} ${u.ban.until ? `Until ${day(u.ban.until)}` : "(permanent)"}` : "None"],
              ].map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            <p className="mt-5 text-xs text-muted-foreground">Suspend, ban and role changes (ADM-01, AUD-05) arrive with the API; they need the audit trail and email notices.</p>
          </Panel>
          <div className="lg:w-96"><MembershipCard name={u.name} regNo={u.regNo} number={u.membership.number} programme={u.programme} validUntil={u.membership.validUntil} active={u.membership.state === "active" || u.membership.state === "renewal_due"} /></div>
        </div>
      )}

      {tab === "invoices" && (
        <div className="space-y-5">
          <DataTable caption="Invoices" head={["Invoice", "For", "Issued", "Due", "Amount", "Status"]} minWidth={640}
            empty={invoices.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No invoices.</p> : undefined}>
            {invoices.map((i) => <tr key={i.number}><td className="p-3 font-mono text-xs">{i.number}</td><td className="p-3">{i.description}</td><td className="p-3">{day(i.issuedOn)}</td><td className="p-3">{day(i.due)}</td><td className="p-3 font-semibold">{mwk(i.amount)}</td><td className="p-3"><InvoiceStatus s={i.status} /></td></tr>)}
          </DataTable>
          <DataTable caption="Payments" head={["When", "For", "Channel", "Reference", "Amount", "Status"]} minWidth={640}
            empty={payments.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No payments.</p> : undefined}>
            {payments.map((p) => <tr key={p.ref}><td className="whitespace-nowrap p-3">{dayTime(p.at)}</td><td className="p-3">{p.source}</td><td className="p-3">{p.channel}</td><td className="p-3 font-mono text-xs">{p.ref}</td><td className="p-3 font-semibold">{mwk(p.amount)}</td><td className="p-3"><PayStatus s={p.status} /></td></tr>)}
          </DataTable>
        </div>
      )}

      {tab === "events" && (
        <DataTable caption="Event bookings" head={["Event", "Date", "Status", "Ticket", "Price", "Checked in"]} minWidth={640}
          empty={bookings.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No bookings.</p> : undefined}>
          {bookings.map((b) => { const e = eventById(b.eventId)!; return <tr key={b.id}><td className="p-3 font-semibold">{e.title}</td><td className="p-3">{day(e.date)}</td><td className="p-3">{b.status.replace("_", " ")}</td><td className="p-3 font-mono text-xs">{b.ticketRef ?? "None"}</td><td className="p-3">{b.price ? mwk(b.price) : "Free"}</td><td className="p-3">{b.checkedIn ? "Yes" : "No"}</td></tr>; })}
        </DataTable>
      )}

      {tab === "activity" && admin.permissions.includes("audit.view") && (
        <Panel title="Activity timeline (AUD-02)">
          {activity.length === 0 ? <p className="text-sm text-muted-foreground">Nothing recorded since the server started.</p> : (
            <ol className="relative space-y-4 border-l-2 pl-5">{activity.map((a) => (
              <li key={a.id} className="relative text-sm"><span className="absolute -left-[27px] top-1.5 size-3 rounded-full bg-accent" aria-hidden="true" />
                <p className="font-semibold">{ACTION_LABEL[a.action]}</p><p className="text-muted-foreground">{dayTime(a.at)} · {a.device} · {a.ip}{a.detail ? ` · ${a.detail}` : ""}</p></li>))}</ol>
          )}
        </Panel>
      )}
    </div>
  );
}
