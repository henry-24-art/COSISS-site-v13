/** WEBSITE BUILDER: the shape of everything the builder edits on the public website, and the defaults it starts from.
 *  Client-safe (the builder's editor imports it). The draft and the published copy are both a SiteDoc; the public site
 *  only ever reads the published one. Events, news, announcements and pictures stay in their own portals: the builder
 *  arranges the pages around them and edits the words and pictures that aren't published from anywhere else. */

import { z } from "zod";

export const SITE_PAGES = ["home", "about", "activities", "events", "news", "recognition", "partners", "connect", "contact"] as const;
export type SitePageId = (typeof SITE_PAGES)[number];

/** Sections, in the page each one lives on. The order inside a page is fixed by the design. */
export const SECTIONS = {
  hero: { page: "home", label: "Opening" },
  about: { page: "about", label: "About the society" },
  principle: { page: "about", label: "Statement band" },
  activities: { page: "activities", label: "What we do" },
  events: { page: "events", label: "Events" },
  news: { page: "news", label: "News" },
  recognition: { page: "recognition", label: "Recognised members" },
  partners: { page: "partners", label: "Partners" },
  connect: { page: "connect", label: "COSISS Connect" },
  join: { page: "contact", label: "Join banner" },
  footer: { page: "contact", label: "Footer and contacts" },
} as const satisfies Record<string, { page: SitePageId; label: string }>;
export type SectionId = keyof typeof SECTIONS;
export const SECTION_IDS = Object.keys(SECTIONS) as SectionId[];

export const PAGE_LABEL: Record<SitePageId, string> = {
  home: "Home", about: "About", activities: "Activities", events: "Events", news: "News", recognition: "Recognition",
  partners: "Partners", connect: "COSISS Connect", contact: "Contact",
};

/** Stand-in photographs shipped with the site (public/assets/img, credited on /credits). */
export const STOCK_PHOTOS = ["aboutLab", "codeMonitor", "workshopTable", "serverRacks", "codeSyntax", "lectureHall", "demoPitch"] as const;
export type StockPhoto = (typeof STOCK_PHOTOS)[number];

export const ICONS = ["BookOpen", "Briefcase", "Lightbulb", "Trophy", "Users", "Network", "Code", "Rocket", "GraduationCap", "Cpu"] as const;

export const THEMES = {
  // sheen: the light sweeping across emphasised words, [edge, middle, peak], on light pages and on dark bands.
  classic: { label: "CoSISS", note: "Navy and lime, from the brand colour guide", primary: "#1f398d", accent: "#a8e200", accentInk: "#4e7a00", band: "#162842", darkPrimary: "#8eafe8", sheen: ["#1f398d", "#3a6fd0", "#7fb0ff"], sheenDark: ["#8eafe8", "#cfe0ff", "#ffffff"] },
  gold: { label: "Blue and gold", note: "The colours before the recolour", primary: "#315caa", accent: "#d4a62a", accentInk: "#8a6a10", band: "#20232a", darkPrimary: "#8eafe8", sheen: ["#25468c", "#3a6fd0", "#7fb0ff"], sheenDark: ["#8eafe8", "#cfe0ff", "#ffffff"] },
  signal: { label: "Signal", note: "Black and signal yellow", primary: "#17191f", accent: "#f5c400", accentInk: "#8a6d00", band: "#111214", darkPrimary: "#f5c400", sheen: ["#17191f", "#3a3d45", "#a88600"], sheenDark: ["#f5c400", "#ffe27a", "#ffffff"] },
  forest: { label: "Forest", note: "Deep green with amber", primary: "#1f6b4f", accent: "#e0a526", accentInk: "#8a5f00", band: "#13231c", darkPrimary: "#7fd1ad", sheen: ["#154a37", "#1f6b4f", "#4fb38a"], sheenDark: ["#7fd1ad", "#c8f0dc", "#ffffff"] },
  ember: { label: "Ember", note: "Ink with a warm red", primary: "#b23a2b", accent: "#f0a43a", accentInk: "#9a5a00", band: "#1d1716", darkPrimary: "#f08a7c", sheen: ["#8a2a1e", "#b23a2b", "#e66a55"], sheenDark: ["#f08a7c", "#ffd0c8", "#ffffff"] },
} as const;
export type ThemeId = keyof typeof THEMES;

/* ---------------- validation ---------------- */

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
/** Links stay on the site (/donate, #news) or go to a full https address, mailto: or tel:. Nothing else runs. */
const href = z.string().trim().max(300).refine(
  (v) => v === "" || /^\/(?!\/)/.test(v) || v.startsWith("#") || /^https:\/\/[^\s]+$/i.test(v) || /^mailto:[^\s]+$/i.test(v) || /^tel:[+\d\s-]+$/i.test(v),
  "Use a site address such as /donate, a full https:// address, mailto: or tel:.",
);
const link = z.object({ label: text(40), href });
const image = z.object({ stock: z.enum(STOCK_PHOTOS).nullable(), media: z.string().max(40).nullable() });

export const siteSchema = z.object({
  theme: z.enum(Object.keys(THEMES) as [ThemeId, ...ThemeId[]]),
  pages: z.array(z.object({ id: z.enum(SITE_PAGES), label: text(30), enabled: z.boolean(), inMenu: z.boolean() })).length(SITE_PAGES.length),
  hero: z.object({ eyebrow: text(80), line1: text(60), line2: text(60), lead: text(400), primary: link, secondary: link, image }),
  about: z.object({ title: text(60), em: text(60), lead: text(500), facts: z.array(z.object({ label: text(40), text: text(300) })).max(6), image, link }),
  principle: z.object({ eyebrow: text(40), sentence: text(240) }),
  activities: z.object({ title: text(60), em: text(60), intro: text(300), items: z.array(z.object({ icon: z.enum(ICONS), title: text(80), text: text(300) })).max(8), image }),
  events: z.object({ title: text(60), em: text(60), intro: text(300), empty: text(120) }),
  news: z.object({ title: text(60), em: text(60), empty: text(120) }),
  recognition: z.object({ title: text(60), em: text(60), intro: text(300), people: z.array(z.object({ name: text(60), award: text(80), year: text(12), image })).max(9) }),
  partners: z.object({ title: text(60), em: text(60), intro: text(300), items: z.array(z.object({ name: text(60), detail: text(200), href })).max(12) }),
  connect: z.object({ title: text(60), em: text(60), intro: text(300), note: text(400) }),
  join: z.object({ eyebrow: text(40), headline: text(80), strong: text(80), text: text(300), button: link, words: z.array(text(20)).max(8) }),
  footer: z.object({ tagline: text(120), strong: text(40), address: text(120), email: text(120), links: z.array(link).max(6) }),
});
export type SiteDoc = z.infer<typeof siteSchema>;
export type SiteImage = z.infer<typeof image>;

/* ---------------- defaults: today's homepage, word for word ---------------- */

const stock = (s: StockPhoto): SiteImage => ({ stock: s, media: null });

export const DEFAULT_SITE: SiteDoc = {
  theme: "classic",
  pages: [
    { id: "home", label: "Home", enabled: true, inMenu: false },
    { id: "about", label: "About", enabled: true, inMenu: true },
    { id: "activities", label: "Activities", enabled: true, inMenu: false },
    { id: "events", label: "Events", enabled: true, inMenu: true },
    { id: "news", label: "News", enabled: true, inMenu: true },
    { id: "recognition", label: "Recognition", enabled: true, inMenu: true },
    { id: "partners", label: "Partners", enabled: true, inMenu: true },
    { id: "connect", label: "COSISS Connect", enabled: true, inMenu: true },
    { id: "contact", label: "Contact", enabled: true, inMenu: true },
  ],
  hero: {
    eyebrow: "MUBAS Chichiri, Blantyre",
    line1: "Computing happens",
    line2: "after the lecture.",
    lead: "COSISS is the computing society at MUBAS. It brings students together to share knowledge, build skills that are not taught in class, showcase innovations and recognise outstanding members.",
    primary: { label: "Join the society", href: "/sign-up" },
    secondary: { label: "See this semester", href: "#events" },
    image: stock("aboutLab"),
  },
  about: {
    title: "What COSISS is,", em: "and why to join.",
    lead: "COSISS is the computing society at MUBAS, under the ICT department. It brings students together to share knowledge, build skills that are not taught in class, showcase innovations and recognise outstanding members.",
    facts: [
      { label: "Mission", text: "[Mission statement: awaiting approval from the executive.]" },
      { label: "Vision", text: "[Vision statement: awaiting approval from the executive.]" },
      { label: "Benefits of membership", text: "Member pricing on events, members-only content and resources, and a digital membership card." },
      { label: "History", text: "[History and date of establishment to be supplied.]" },
    ],
    image: stock("aboutLab"),
    link: { label: "See what we run each week", href: "#activities" },
  },
  principle: { eyebrow: "How we work", sentence: "Computing at *MUBAS* works best when students write real *code,* review one another's systems, and ship *together.*" },
  activities: {
    title: "What COSISS", em: "is for.", intro: "Sharing knowledge, building skills, showcasing innovations and recognising members.",
    items: [
      { icon: "BookOpen", title: "Share knowledge", text: "[Description to be supplied]" },
      { icon: "Briefcase", title: "Build skills beyond the classroom", text: "[Description to be supplied]" },
      { icon: "Lightbulb", title: "Showcase innovations", text: "[Description to be supplied]" },
      { icon: "Trophy", title: "Recognise outstanding members", text: "[Description to be supplied]" },
    ],
    image: stock("codeMonitor"),
  },
  events: { title: "What is on", em: "next.", intro: "Workshops, talks and the hackathon, as the executive confirms them.", empty: "The next events are being planned." },
  news: { title: "Latest", em: "news.", empty: "News from the society will appear here." },
  recognition: {
    title: "Celebrating", em: "our members.", intro: "Award winners and outstanding members, by year and award.",
    people: [
      { name: "[Member name]", award: "[Award]", year: "[Year]", image: stock("aboutLab") },
      { name: "[Member name]", award: "[Award]", year: "[Year]", image: stock("demoPitch") },
      { name: "[Member name]", award: "[Award]", year: "[Year]", image: stock("codeMonitor") },
    ],
  },
  partners: {
    title: "Organisations", em: "that work with us.", intro: "Partner organisations, with their logos and links, are listed here once confirmed.",
    items: [
      { name: "[Partner name]", detail: "[Detail]", href: "#connect" },
      { name: "[Partner name]", detail: "[Detail]", href: "#connect" },
      { name: "[Partner name]", detail: "[Detail]", href: "#connect" },
    ],
  },
  connect: {
    title: "COSISS Connect:", em: "mentors and mentees.", intro: "Register your interest as a mentor or a mentee.",
    note: "COSISS Connect is the society's mentorship programme.",
  },
  join: {
    eyebrow: "Join COSISS", headline: "Bring a laptop.", strong: "Leave with something running.",
    text: "Connect with a community that believes in learning, building and creating what comes next.",
    button: { label: "Join COSISS", href: "/sign-up" },
    words: ["Build", "Learn", "Compete", "Connect", "Ship"],
  },
  footer: {
    tagline: "Computer Science and Information Systems Society,", strong: "MUBAS.",
    address: "Chichiri, Blantyre, Malawi", email: "[Contact email to be supplied]",
    links: [
      { label: "LinkedIn", href: "" },
      { label: "Facebook", href: "" },
      { label: "TikTok", href: "" },
    ],
  },
};

/** Fills anything missing from a saved copy with the defaults (older saves, or a section added in a later version). */
export function withDefaults(raw: unknown): SiteDoc {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<SiteDoc>;
  const merged = { ...DEFAULT_SITE } as Record<string, unknown>;
  for (const k of Object.keys(DEFAULT_SITE) as (keyof SiteDoc)[]) {
    const v = r[k];
    if (v === undefined) continue;
    const d = DEFAULT_SITE[k];
    merged[k] = d && typeof d === "object" && !Array.isArray(d) && v && typeof v === "object" && !Array.isArray(v) ? { ...d, ...v } : v;
  }
  // Every page exactly once, in the saved order, new ones at the end.
  const saved = Array.isArray(r.pages) ? r.pages.filter((p) => SITE_PAGES.includes(p?.id)) : [];
  const seen = new Set<string>();
  const pages = [...saved, ...DEFAULT_SITE.pages].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  merged.pages = pages.map((p) => (p.id === "home" ? { ...p, enabled: true } : p));
  const parsed = siteSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_SITE;
}

/** A page's address on the site, or in the builder's preview. */
export const pageHref = (id: SitePageId, base = "/home") => (id === "home" ? base : `${base}#${id}`);

/** "#news" style links point at a page of the home site; on other routes they need the /home prefix. */
export function resolveHref(h: string, base = "/home") {
  if (h.startsWith("#")) return `${base}${h}`;
  return h;
}

/** The statement band marks highlighted words with *stars*. */
export function parseSentence(s: string) {
  return s.split(/\s+/).filter(Boolean).map((w) => {
    const m = /^\*(.+)\*$/.exec(w);
    return { text: m ? m[1] : w.replace(/\*/g, ""), strong: !!m };
  });
}

/** The pages shown in the main menu, in the builder's order. */
export function menuLinks(doc: SiteDoc, base = "/home") {
  return doc.pages.filter((p) => p.enabled && p.inMenu && p.id !== "home").map((p) => ({ href: pageHref(p.id, base), label: p.label || PAGE_LABEL[p.id] }));
}

/** CSS custom properties for the chosen colour theme ("classic" is the stylesheet itself). Doubled selectors so it
 *  wins over globals.css wherever the style tag lands. */
export function themeCss(id: ThemeId) {
  const t = THEMES[id];
  if (!t || id === "classic") return "";
  const sheen = ([a, b, c]: readonly string[]) => `linear-gradient(100deg, ${a} 0%, ${b} 38%, ${c} 50%, ${b} 62%, ${a} 100%)`;
  return `:root:root{--primary:${t.primary};--ring:${t.primary};--royal:${t.primary};--accent:${t.accent};--accent-ink:${t.accentInk};--accent-foreground:${id === "gold" || id === "signal" ? "#17191f" : "#162842"};--band:${t.band};--sheen:${sheen(t.sheen)};--sheen-dark:${sheen(t.sheenDark)}}` +
    `.dark.dark{--primary:${t.darkPrimary};--ring:${t.darkPrimary};--accent:${t.accent}}`;
}
