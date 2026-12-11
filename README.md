# COSISS website, member portal and staff portals (prototype)

Run it: double-click `start-cosiss.bat`, or `npm install` then `npm run dev`, and open http://localhost:3000.

## It starts empty

There are no sample members, invoices, payments, events, news or pictures. Everything you see is what people create.

Everything is saved to disk in `.data/` (set `CONTENT_DIR` to move it), so accounts, records and content survive a
restart:

- `records.json`: accounts, invoices, payments, event bookings, donations
- `content.json`: events, calendar dates, news, announcements, picture details
- `audit.json`: the audit log
- `verify.json`: email verification links that haven't been used yet
- `media/`: uploaded pictures, resized to WebP

Delete `.data/` to start again from nothing. The Go API and Postgres replace this when they're connected.

## First run: create the first admin

1. Start the site. Because no admin exists yet, the server log prints a one-time code:
   `[setup] No admin account yet. Open /setup and enter this code: XXXXXXXXXX`
   (or set `SETUP_CODE` yourself before starting).
2. Open http://localhost:3000/setup (the sign-in page links to it), enter the code and create the owner account.
3. That account is the super admin. `/setup` closes as soon as it exists.

## Roles and portals

Everyone signs up as a member (`/sign-up` for MUBAS students, `/sign-up/associate` for everyone else). Staff roles are
given on top of that by an admin: **Member register > open the person > Roles tab**. Any number of people can hold the
same role, so two people can share the Events portal. A person keeps their member portal and gets a link to their
staff portal.

| Role | Portal | What they can do |
| --- | --- | --- |
| Events director | Events portal | Create and publish events (with a banner), choose the dates and add them to the calendar (exams, breaks, meetings, deadlines). Published events and dates show on the website and in every member's portal. |
| Publicity secretary | Publicity portal | Post announcements (members only, or also on the website), write and publish news, upload pictures and choose which go in the public photo gallery (`/gallery`). |
| Treasurer | Treasurer | Finance dashboard, invoices, donations, record payments (membership, event tickets, donations), CSV exports. |
| Executive | Executive | Everything the Events director and Publicity secretary can do, plus analytics. |
| Admin | Admin | Members, applications, events and content, analytics, audit log, roles. |
| Super admin | Admin | Everything, including giving and removing the super admin role. The last super admin can't be removed. |

Each portal only shows the pages its roles allow, and the server refuses the rest. **Admin > Roles and permissions**
lists what each role can do and who holds a staff role.

## Donations

Anyone can give at `/donate` (linked as **Donate** in the menu and footer), with or without an account. The form asks
for name, phone number, whether they're a student (and what they do if not) and the amount, then:

- until PayChangu is switched on, the donor gets a reference (`DON-2026-00001`) to pay the Treasurer, who records it
  under **Admin > Finance > Donations**;
- once `PAYCHANGU_SECRET_KEY` and `PAYCHANGU_WEBHOOK_SECRET` are set, the donor pays on PayChangu's checkout and the
  site confirms it on its own.

The page runs on a JSON API (`POST /api/donations`, `GET /api/donations/{ref}`, `POST /api/payments/webhook`), ready
for the payment system and for other apps. **[docs/payments-api.md](docs/payments-api.md)** has the requests,
responses and the steps to switch PayChangu on. Paid donations count as income on the Treasurer dashboard.

## Not connected yet

- Online payment (PayChangu) for membership and tickets: the portal tells members to pay the Treasurer and quote
  their invoice number; the Treasurer records it (invoices, and event bookings under each event's Bookings tab).
  Donations already use the payment layer in `src/lib/payments`, so these can follow the same way.
- Email: verification links are printed in the server log (`[email] Verification link for ...`). They work once and
  expire after 24 hours. Signed-in members can ask for a new one from their dashboard.

The sign-in field is labelled "Username" but also accepts a registration number or email (AUTH-03).

## Try it from scratch

1. Delete `.data/`, start the site, and create the owner at `/setup` with the code from the log.
2. In a private window, sign up two people. As the owner, open each in **Member register**, then the **Roles** tab:
   make one an Events director and the other a Publicity secretary.
3. Sign in as the Events director: add an event with a banner and a calendar date. Check the homepage Events section
   and `/calendar`.
4. Sign in as the Publicity secretary: post an announcement for the website, upload a picture and tick "Show in the
   photo gallery", publish a news article. Check the homepage News section and `/gallery`.
5. Sign up a member, open the verification link from the log, finish the profile and apply. As the owner (or a
   Treasurer), open the invoice and record the payment: the member becomes active and gets a member card.

## What's where

- `src/app/(auth)`: sign-in, `/setup`, sign-up for MUBAS students (`/sign-up`) and associates (`/sign-up/associate`),
  forgot password, `/verify-email`.
- `src/app/account`: member portal. Overview with announcements, invoices and payments, member benefits (locked until
  paid), events, calendar, tickets (real QR codes), profile, security.
- `src/app/admin`: staff portals. Dashboard, member register (with Roles tab), applications, events (Overview, Bookings,
  Check-in), calendar, announcements, news, pictures and gallery, Treasurer dashboard, invoices, analytics, roles and
  permissions, audit log.
- `src/lib/auth/permissions.ts`: roles and what each can do.
- `src/lib/data`: records and saving to disk (`persist.ts`), donations. `src/lib/content`: events, dates, news,
  announcements, pictures.
- `src/lib/payments`: the payment layer (provider interface, PayChangu). `src/app/api`: the donations and payments API.
- `src/app/(public)`: website pages, including `/news/[slug]`, `/calendar`, `/gallery` and `/donate`.
- `src/components/dash`: shared dashboard blocks (sidebar, stat cards, panels, charts, tabs, tables).
- `src/components/motion/char-text.tsx`: heading animations (Cursor Scramble, Telegram) ported from Codrops' Text
  Character Animations (MIT).
