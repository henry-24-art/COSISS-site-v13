# COSISS website, member portal and staff portals

The website of COSISS, the Computer Science and Information Systems Society at MUBAS, with a member portal, staff portals for the
society's officers, and a donations page ready for online payment.

- **Website:** home, events, news, calendar, photo gallery, donations.
- **Member portal (`/account`):** membership application and invoices, events and tickets with QR codes, calendar,
  announcements, profile.
- **Staff portals (`/admin`):** one desk per role: Events director, Publicity secretary, Treasurer, Executive, Admin,
  Super admin.
- **Donations (`/donate`):** anyone can give; the Treasurer records payments, or PayChangu confirms them online.

It starts empty: no sample members, payments, events, news or pictures. Everything you see is what people create.

## Quick start

On a computer: double-click `start-cosiss.bat` (Windows), or run `npm install` then `npm run dev`, and open
http://localhost:3000. Then create the first admin at `/setup` with the code printed in the window.

Online: import this repo into Vercel and add Upstash for Redis and a Blob store from the project's Storage tab. Step by
step: [docs/deploy-vercel.md](docs/deploy-vercel.md).

## Documentation

| Guide | For | Covers |
| --- | --- | --- |
| [Putting the site online with Vercel](docs/deploy-vercel.md) | whoever runs the site | import, database and picture storage, settings, first admin, domain, PayChangu |
| [Running the site on a computer](docs/getting-started.md) | developers, testers | install, first admin, settings, trying everything, project layout |
| [Roles and portals](docs/roles-and-portals.md) | admins | signing up, membership, events, every role and what it can do, giving roles, audit log |
| [Running the website's content](docs/content-manager.md) | Events director, Publicity secretary | events, calendar dates, announcements, news, pictures and the gallery |
| [Donations](docs/donations.md) | Treasurer | the donate page, recording and cancelling donations, exports |
| [Donations and payments API](docs/payments-api.md) | developers | endpoints, errors, webhooks, switching on PayChangu |
| [Where the site saves things](docs/storage.md) | developers, whoever runs the site | disk or Upstash Redis and Vercel Blob, backups, starting again |

## Not connected yet

- **Email:** verification links are written to the server log (`[email] Verification link for ...`). They work once
  and expire after 24 hours; members can ask for a new one from their dashboard.
- **Online payment for membership and tickets:** members pay the Treasurer and quote their invoice number; the
  Treasurer records it. Donations already use the payment layer in `src/lib/payments`, so these can follow the same way.
- **Pages and theme, Inbox, and "Site, email, payments":** listed in the staff menu as coming later.
- **Go API and Postgres** (TRD): the site keeps its records itself until then ([storage.md](docs/storage.md)).

## Keeping it safe

- Secrets (`SESSION_PASSWORD`, storage tokens, PayChangu keys) live only in `.env.local` on a computer or in Vercel's
  settings. `.env*` files are ignored by Git, except `.env.example`, which holds names only.
- `.data/` holds real members' details once used. It is ignored by Git; never commit it or share backups openly.
- Passwords are stored only as salted scrypt hashes. Sign-in is limited to 5 failed tries per 15 minutes. Every
  staff action is in the audit log.

## Credits

Heading animations in `src/components/motion/char-text.tsx` (Cursor Scramble, Telegram) are ported from Codrops'
Text Character Animations (MIT).
