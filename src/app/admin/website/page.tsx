import Link from "next/link";
import { ArrowUpRight, CalendarDays, Images, LayoutTemplate, Megaphone, Newspaper, Palette } from "lucide-react";
import { requireAdmin } from "../../../lib/auth/dal";
import { syncFromRemote } from "../../../lib/data/persist";
import { siteState } from "../../../lib/site/store";
import { THEMES } from "../../../lib/site/schema";
import { PageHeader, Panel, Pill, StatCard, btn } from "../../../components/dash/ui";
import { ScaledFrame } from "../../../components/site/scaled-frame";

const when = (stamp: string | null) => (stamp ? new Date(`${stamp}:00Z`).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : "Never");

/** The website at a glance: what is live, whether a draft is waiting, and the way into the builder. */
export default async function WebsiteAdmin() {
  const user = await requireAdmin("/admin/website", "content.edit");
  await syncFromRemote();
  const s = siteState();
  const pagesOn = s.draft.pages.filter((p) => p.enabled).length;
  const can = (p: string) => user.permissions.includes(p as never);
  const portals = [
    { href: "/admin/events", label: "Events", icon: CalendarDays, note: "Feed the Events page and the calendar.", ok: can("events.manage") },
    { href: "/admin/news", label: "News", icon: Newspaper, note: "Articles on the News page.", ok: can("news.manage") },
    { href: "/admin/announcements", label: "Announcements", icon: Megaphone, note: "Notices above the news.", ok: can("news.manage") },
    { href: "/admin/media", label: "Pictures", icon: Images, note: "The library the builder picks from.", ok: can("media.manage") },
  ].filter((p) => p.ok);
  return (
    <div className="space-y-10">
      <PageHeader
        title="Website"
        description="Change the words, pictures, pages, menu and colours of the public website in the builder, see the result as you type, and publish when it looks right."
        actions={<>
          <a href="/home" target="_blank" rel="noreferrer" className={btn.outline}>View the live site <ArrowUpRight className="size-4" aria-hidden="true" /></a>
          <Link href="/builder" className={btn.gold}><LayoutTemplate className="size-4" aria-hidden="true" /> Open the builder</Link>
        </>}
      />

      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
        <StatCard label="Live version" value={s.publishedAt ? when(s.publishedAt) : "Original"} hint={s.publishedBy ? `Published by ${s.publishedBy}` : "Not changed in the builder yet"} />
        <StatCard label="Draft" value={s.dirty ? "Changes waiting" : "Same as live"} hint={s.draftUpdatedAt ? `Last edited ${when(s.draftUpdatedAt)}${s.draftUpdatedBy ? ` by ${s.draftUpdatedBy}` : ""}` : "Nothing edited yet"} tone={s.dirty ? "gold" : "default"} />
        <StatCard label="Pages switched on" value={`${pagesOn} of ${s.draft.pages.length}`} hint={`Theme: ${THEMES[s.draft.theme].label}`} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Your draft" action={s.dirty ? <Pill tone="amber">Not published</Pill> : <Pill tone="green">Live</Pill>}>
          <Link href="/builder" className="group relative block overflow-hidden border bg-surface" aria-label="Open the draft in the builder">
            <ScaledFrame src="/site-preview" title="Draft preview" />
            <span className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/40">
              <span className={`${btn.gold} opacity-0 transition group-hover:opacity-100`}>Edit in the builder</span>
            </span>
          </Link>
        </Panel>

        <div className="space-y-8">
          <Panel title="What the builder changes">
            <ul className="space-y-3 text-[0.95rem]">
              <li className="flex gap-3"><LayoutTemplate className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><span><b>Pages and menu.</b> Switch pages on or off, rename them in the menu and drag them into order.</span></li>
              <li className="flex gap-3"><Newspaper className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><span><b>Every section&apos;s words and pictures:</b> the opening, about, activities, recognised members, partners, the join banner and the footer contacts.</span></li>
              <li className="flex gap-3"><Palette className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><span><b>Colour theme</b> for the whole public site.</span></li>
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">Each publish is kept, so an earlier version can be brought back from the builder&apos;s Versions panel.</p>
          </Panel>
          {portals.length > 0 && (
            <Panel title="Published from the portals">
              <p className="mb-4 text-sm text-muted-foreground">These appear inside the builder&apos;s pages by themselves. Edit them in their own place:</p>
              <ul className="divide-y border-y">
                {portals.map((p) => (
                  <li key={p.href}><Link href={p.href} className="flex items-center gap-3 py-3 hover:text-primary"><p.icon className="size-4 text-muted-foreground" aria-hidden="true" /><span className="font-semibold">{p.label}</span><span className="text-sm text-muted-foreground">{p.note}</span></Link></li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
