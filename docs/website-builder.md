# The website builder

**Staff portal > Website builder > Open the builder** (or go straight to `/builder`). Admins and super admins have it
(the "Edit website pages and theme" permission).

The builder edits the public website the way a site builder does: you see the real site, click what you want to change,
and type. Nothing reaches visitors until you press **Publish**.

## The screen

| Part | What it does |
| --- | --- |
| Left: **Pages** | The site's pages in menu order. Drag a page to move it in the menu. The ☰ button puts a page in or out of the main menu; the eye switches the page on or off. Click a page to see its sections, and a section to edit it. |
| Left: **Theme** | Colour themes for the whole public site: CoSISS (navy and lime from the brand colour guide, white sections, headings in green and navy; the default), Blue and gold (the colours before the recolour), Signal, Forest, Ember. |
| Left: **Versions** | What is live, every earlier publish, and the original design. **Load into draft** brings one back for you to check and publish. **Discard draft changes** goes back to what is live. |
| Middle | The site, built from your draft, at computer, tablet or phone width. Click any section in it to edit that section. The menu inside works, so you can move between pages. |
| Right | The selected section's words, buttons, pictures and lists, or the selected page's settings (name in the menu, on or off, in the menu or not). |
| Top | Draft status, undo and redo (Ctrl+Z, Ctrl+Shift+Z), **Preview** (the draft in its own tab) and **Publish**. |

Every change is saved to the draft about a second after you stop typing, so closing the tab loses nothing.

## What it edits

- The opening (headline, introduction, both buttons, the wide picture).
- About: heading, introduction, the facts (mission, vision and so on), picture, link.
- The statement band: put `*stars*` round words to light them up in gold.
- Activities, recognised members and partners: add, remove and reorder items, with pictures and icons.
- Events and News: headings and the "nothing published yet" lines. The events, articles and notices themselves still come
  from the Events and Publicity portals.
- COSISS Connect: the words beside the form.
- The join banner, including the moving words, and the footer's tagline, address, email and social links.

Pictures come from the picture library, the stand-in photographs, or a new upload right in the picker (the same checks
as **Pictures and gallery**). A library picture used by the builder can't be deleted from the library.

Button links can go to a page of the site, sign-up, sign-in, donate, the calendar, the gallery, or any `https://`,
`mailto:` or `tel:` address. Other kinds of address are refused.

## Publishing

**Publish** asks for an optional note ("New partner list"), then the live site changes at once. The version it
replaced is kept under **Versions** (the last 20). Publishing, discarding and restoring are written to the audit log;
autosaves are not.

A page that is switched off disappears from the menu and the footer, and old links to it open Home.

## Where it is stored

In the "content" document with events and news ([storage.md](storage.md)), under `site`: the draft, the published
copy and the earlier versions. The defaults (today's words) are in `src/lib/site/schema.ts`; adding a field means one
line there and one in `src/components/site/builder/fields.ts`.
