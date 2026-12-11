# COSISS website, member portal and admin console (prototype)

Run it: double-click `start-cosiss.bat`, or `npm install` then `npm run dev`, and open http://localhost:3000.

All data is **sample data held in memory** (`src/lib/demo/db.ts`). Anything you change (payments, sign-ups, voided
invoices) resets when the server restarts. Payments are demo payments standing in for PayChangu.

## Demo logins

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

- `src/app/(auth)`: sign-in, sign-up (Join COSISS), forgot password. One card style for all three.
- `src/app/account`: member portal. Dashboard, invoices and payments, member benefits (locked until paid), events, tickets, profile, security.
- `src/app/admin`: admin console. Dashboard, member register (+ member detail tabs), applications, events (+ Overview / Bookings / Check-in tabs),
  Treasurer dashboard, invoices (+ void / record cash), analytics, roles and permissions, audit log. The sidebar only shows what your roles allow.
- `src/components/dash`: shared dashboard blocks (sidebar, stat cards, panels, bar and column charts, URL tabs, tables).
- `src/components/motion/char-text.tsx`: heading animations (Cursor Scramble, Telegram) ported from Codrops' Text Character Animations (MIT).

## Things to try

1. Sign in as `thoko`, open **Member benefits**: you're sent to your invoice with a "Pay to unlock" banner. Pay it and the lock lifts.
2. Click **Join COSISS** and create an account; the dashboard asks you to verify your email and finish your profile, then apply.
3. Sign in as `treasurer`: Treasurer dashboard with period switch, income by source and channel, CSV exports; open an invoice to void it or record cash.
