# COSISS website, member portal and admin console (prototype)

Run it: double-click `start-cosiss.bat`, or `npm install` then `npm run dev`, and open http://localhost:3000.

Two kinds of data:

- **Website content** (news, events, calendar dates, uploaded images) is saved to disk in `.data/` (set `CONTENT_DIR` to
  move it). It starts empty: nothing shows on the homepage or in the member portal until an admin publishes it from
  **Admin > Content**. Delete `.data/` to start again.
- **Accounts, invoices and payments** are sample records held in memory (`src/lib/demo/db.ts`) until the API is
  connected. They reset when the server restarts.

Online payment (PayChangu) isn't connected, so the portal tells members to pay the Treasurer and quote their invoice
number; the Treasurer records it in the admin console (invoices, and event bookings under each event's Bookings tab).
Email isn't connected either: verification links are printed in the server log (`[email] Verification link ...`).

## Test logins

| Who | Username | Password |
| --- | --- | --- |
| Member (active) | `BIS/25/ODL/060` (or `chikondi`) | `Member#2026` |
| New user, first invoice unpaid | `thoko` | `Thoko#2026` |
| Member in grace period | `grace` | `Grace#2026` |
| Admin (Innovations Director) | `admin` | `Admin#2026` |
| Treasurer | `treasurer` | `Treasurer#2026` |
| Super admin | `lead@cosiss.example` | `Super#2026` |
| Suspended account | `blocked` | `Blocked#2026` |

The sign-in field is labelled "Username" but still accepts a registration number or email (AUTH-03).

## What's where

- `src/app/(auth)`: sign-in, sign-up for MUBAS students (`/sign-up`), sign-up for associate members who aren't MUBAS
  students (`/sign-up/associate`), forgot password. One card style for all. Both sign-ups ask for the password twice.
- `src/app/account`: member portal. Overview, invoices and payments, member benefits (locked until paid), events, calendar, tickets (real QR codes), profile, security. Shows only the member's own records and what admins have published.
- `src/app/admin/{events,news,calendar,media}` and `src/app/admin/content-actions.ts`: the content manager. Upload images (resized to WebP, description required), write news with a cover, create and publish events with a banner, add calendar dates (exams, breaks, meetings, deadlines; public or members only).
- `src/app/(public)/news/[slug]`, `src/app/(public)/calendar`: article pages and the public calendar. The homepage Events and News sections read the same content.
- `src/app/admin`: admin console. Dashboard, member register (+ member detail tabs), applications, events (+ Overview / Bookings / Check-in tabs),
  Treasurer dashboard, invoices (+ void / record cash), analytics, roles and permissions, audit log. The sidebar only shows what your roles allow.
- `src/components/dash`: shared dashboard blocks (sidebar, stat cards, panels, bar and column charts, URL tabs, tables).
- `src/components/motion/char-text.tsx`: heading animations (Cursor Scramble, Telegram) ported from Codrops' Text Character Animations (MIT).

## Things to try

1. Sign in as `admin`, open **Media library**, upload a photo; then **News > New article**, **Events > New event** and **Calendar > Add a date**. Check the homepage, `/calendar` and a member's dashboard.
2. Click **Join COSISS** and create an account (or follow "Not a MUBAS student?"); the dashboard asks you to verify your email (link in the server log) and finish your profile, then apply.
3. Sign in as `thoko`, open **Member benefits**: you're sent to your invoice. Sign in as `treasurer`, open that invoice and record the payment; the lock lifts.
4. Sign in as `treasurer`: Treasurer dashboard with period switch, income by source and channel, CSV exports; open an invoice to void it or record cash.
