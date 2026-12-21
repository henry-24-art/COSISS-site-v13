import type { SectionId } from "../../../lib/site/schema";

/** What the inspector shows for each section. One list drives every form, so adding a field is one line here plus
 *  one in lib/site/schema.ts. */

export type Field =
  | { k: string; label: string; type: "text" | "textarea"; hint?: string; rows?: number; placeholder?: string }
  | { k: string; label: string; type: "link"; hint?: string }
  | { k: string; label: string; type: "image"; hint?: string }
  | { k: string; label: string; type: "icon" }
  | { k: string; label: string; type: "words"; hint?: string; max: number }
  | { k: string; label: string; type: "list"; item: Field[]; max: number; noun: string; title: (x: Record<string, unknown>, i: number) => string; blank: () => Record<string, unknown> };

const heading: Field[] = [
  { k: "title", label: "Heading", type: "text" },
  { k: "em", label: "Heading, underlined part", type: "text", hint: "Shown after the heading with the hand-drawn underline." },
];

export const LIVE: Partial<Record<SectionId, { what: string; links: { href: string; label: string }[] }>> = {
  events: { what: "The events themselves come from the Events portal: publish one there and it appears here straight away.", links: [{ href: "/admin/events", label: "Events" }, { href: "/admin/calendar", label: "Calendar" }] },
  news: { what: "Articles and notices come from the Publicity portal. The latest article leads; public announcements show above it.", links: [{ href: "/admin/news", label: "News" }, { href: "/admin/announcements", label: "Announcements" }, { href: "/admin/media", label: "Pictures" }] },
  connect: { what: "The mentorship sign-up form under the text is built in and stays as it is.", links: [] },
};

export const FIELDS: Record<SectionId, Field[]> = {
  hero: [
    { k: "eyebrow", label: "Small line above", type: "text" },
    { k: "line1", label: "Headline, first line", type: "text" },
    { k: "line2", label: "Headline, second line", type: "text", hint: "Shown in italics with the colour sweep." },
    { k: "lead", label: "Introduction", type: "textarea", rows: 4 },
    { k: "primary", label: "Main button", type: "link" },
    { k: "secondary", label: "Second button", type: "link", hint: "Leave the label empty to hide it." },
    { k: "image", label: "Wide picture", type: "image" },
  ],
  about: [
    ...heading,
    { k: "lead", label: "Introduction", type: "textarea", rows: 4 },
    { k: "image", label: "Portrait picture", type: "image" },
    { k: "facts", label: "Facts", type: "list", max: 6, noun: "fact", title: (x) => String(x.label || "New fact"), blank: () => ({ label: "", text: "" }),
      item: [{ k: "label", label: "Title", type: "text" }, { k: "text", label: "Text", type: "textarea", rows: 3 }] },
    { k: "link", label: "Link under the facts", type: "link" },
  ],
  principle: [
    { k: "eyebrow", label: "Small line above", type: "text" },
    { k: "sentence", label: "Statement", type: "textarea", rows: 3, hint: "Put *stars* round a word to light it up in gold, for example: ship *together.*" },
  ],
  activities: [
    ...heading,
    { k: "intro", label: "Introduction", type: "textarea", rows: 3 },
    { k: "image", label: "Picture beside the list", type: "image", hint: "Shown on computers, not on phones." },
    { k: "items", label: "Activities", type: "list", max: 8, noun: "activity", title: (x) => String(x.title || "New activity"), blank: () => ({ icon: "Lightbulb", title: "", text: "" }),
      item: [{ k: "title", label: "Title", type: "text" }, { k: "text", label: "Description", type: "textarea", rows: 3 }, { k: "icon", label: "Icon", type: "icon" }] },
  ],
  events: [...heading, { k: "intro", label: "Introduction", type: "textarea", rows: 3 }, { k: "empty", label: "When nothing is published", type: "text" }],
  news: [...heading, { k: "empty", label: "When nothing is published", type: "text" }],
  recognition: [
    ...heading,
    { k: "intro", label: "Introduction", type: "textarea", rows: 3 },
    { k: "people", label: "People", type: "list", max: 9, noun: "person", title: (x) => String(x.name || "New person"), blank: () => ({ name: "", award: "", year: "", image: { stock: null, media: null } }),
      item: [{ k: "name", label: "Name", type: "text" }, { k: "award", label: "Award", type: "text" }, { k: "year", label: "Year", type: "text" }, { k: "image", label: "Photo", type: "image" }] },
  ],
  partners: [
    ...heading,
    { k: "intro", label: "Introduction", type: "textarea", rows: 3 },
    { k: "items", label: "Partners", type: "list", max: 12, noun: "partner", title: (x) => String(x.name || "New partner"), blank: () => ({ name: "", detail: "", href: "" }),
      item: [{ k: "name", label: "Name", type: "text" }, { k: "detail", label: "What they do with us", type: "textarea", rows: 2 }, { k: "href", label: "Website", type: "text", placeholder: "https://" }] },
  ],
  connect: [...heading, { k: "intro", label: "Introduction", type: "textarea", rows: 2 }, { k: "note", label: "Note beside the form", type: "textarea", rows: 3 }],
  join: [
    { k: "eyebrow", label: "Small line above", type: "text" },
    { k: "headline", label: "Headline", type: "text" },
    { k: "strong", label: "Headline, bold part", type: "text" },
    { k: "text", label: "Text", type: "textarea", rows: 3 },
    { k: "button", label: "Button", type: "link" },
    { k: "words", label: "Moving words", type: "words", max: 8, hint: "The ribbon that scrolls across the banner." },
  ],
  footer: [
    { k: "tagline", label: "Tagline", type: "text" },
    { k: "strong", label: "Tagline, bold part", type: "text" },
    { k: "address", label: "Address", type: "text" },
    { k: "email", label: "Contact email", type: "text", placeholder: "cosiss@…" },
    { k: "links", label: "Social links", type: "list", max: 6, noun: "link", title: (x) => String(x.label || "New link"), blank: () => ({ label: "", href: "" }),
      item: [{ k: "label", label: "Name", type: "text", placeholder: "LinkedIn" }, { k: "href", label: "Address", type: "text", placeholder: "https://" }] },
  ],
};

/** Where buttons can point. "#page" links open a page of the home site. */
export const LINK_TARGETS: { href: string; label: string }[] = [
  { href: "/sign-up", label: "Join (student sign-up)" },
  { href: "/sign-up/associate", label: "Join (associate sign-up)" },
  { href: "/sign-in", label: "Sign in" },
  { href: "/donate", label: "Donate" },
  { href: "/calendar", label: "Calendar" },
  { href: "/gallery", label: "Gallery" },
  { href: "#about", label: "Page: About" },
  { href: "#activities", label: "Page: Activities" },
  { href: "#events", label: "Page: Events" },
  { href: "#news", label: "Page: News" },
  { href: "#recognition", label: "Page: Recognition" },
  { href: "#partners", label: "Page: Partners" },
  { href: "#connect", label: "Page: COSISS Connect" },
  { href: "#contact", label: "Page: Contact" },
];
