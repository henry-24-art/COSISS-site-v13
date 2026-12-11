# Running the site on a computer

For trying the site, building on it, or running it on a server with a disk. To put it online on Vercel, see
[deploy-vercel.md](deploy-vercel.md) instead.

## What you need

- [Node.js](https://nodejs.org) 20.9 or newer (the LTS download is fine).
- The code: download it from GitHub (**Code** > **Download ZIP**) or `git clone https://github.com/henry-24-art/COSISS-site-v13.git`.

## Start it

**On Windows:** double-click `start-cosiss.bat`. It installs what's needed the first time, then starts the site.

**Anywhere:**

```
npm install
npm run dev
```

Open http://localhost:3000. `npm run dev` reloads as you edit the code. For a faster, production-like run:

```
npm run build
npm start
```

`npm start` (production) refuses to run without `SESSION_PASSWORD`; see Settings below.

## Create the first admin

The site starts empty, with no accounts. The first time:

1. The server log (the black window) prints
   `[setup] No admin account yet. Open /setup and enter this code: XXXXXXXXXX`.
   If you set `SETUP_CODE`, that's the code instead.
2. Open http://localhost:3000/setup (the sign-in page links to it), enter the code, and create the owner account.
3. That account is the **super admin**. `/setup` closes as soon as it exists.

Then sign up other people and give them roles: [roles-and-portals.md](roles-and-portals.md).

## Settings

Settings are environment variables. On a computer, copy `.env.example` to `.env.local` and fill in what you need.
`.env.local` is ignored by Git, so it never reaches GitHub. Restart the site after changing it.

| Key | When | What it does |
| --- | --- | --- |
| `SESSION_PASSWORD` | Required for `npm start` | Protects sign-in cookies. 32+ random characters (`openssl rand -base64 32`). |
| `SETUP_CODE` | Optional | Your own code for `/setup`, instead of the one printed in the log. |
| `CONTENT_DIR` | Optional | Where to save data. Default `.data` in the project folder. |
| `SITE_URL` | Optional locally | The site's public address, for payment and email links. |
| `PAYCHANGU_SECRET_KEY`, `PAYCHANGU_WEBHOOK_SECRET` | Optional | Online donations: [payments-api.md](payments-api.md). |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Vercel | Save to Upstash Redis instead of the disk: [storage.md](storage.md). |
| `BLOB_READ_WRITE_TOKEN` | Vercel | Save pictures to Vercel Blob instead of the disk. |

## Where data goes

Everything is saved in `.data/`, so accounts and content survive a restart. Delete `.data/` to start from nothing.
Details, backups and the Vercel side: [storage.md](storage.md).

`.data/` holds real people's details once the site is used. It is ignored by Git; keep it that way, and never commit
`.env` files.

## Try everything from scratch

1. Delete `.data/`, start the site, and create the owner at `/setup` with the code from the log.
2. In a private window, sign up two people. As the owner, open each in **Member register**, then the **Roles** tab:
   make one an Events director and the other a Publicity secretary.
3. Sign in as the Events director: add an event with a banner and a calendar date. Check the homepage Events section
   and `/calendar`.
4. Sign in as the Publicity secretary: post an announcement for the website, upload a picture and tick "Show in the
   photo gallery", publish a news article. Check the homepage News section and `/gallery`.
5. Sign up a member, open the verification link from the log, finish the profile and apply. As the owner (or a
   Treasurer), open the invoice and record the payment: the member becomes active and gets a member card.
6. Give a donation at `/donate`, then record it as the owner under **Donations**.

## Checks before pushing code

```
npx tsc --noEmit     # types
npm run lint         # code style
npm run build        # the production build Vercel will run
```

## Project layout

| Folder | What's in it |
| --- | --- |
| `src/app/(public)` | the website: home, `/news/[slug]`, `/calendar`, `/gallery`, `/donate` |
| `src/app/(auth)` | sign-in, `/setup`, sign-up for students (`/sign-up`) and associates (`/sign-up/associate`), forgot password |
| `src/app/account` | the member portal |
| `src/app/admin` | the staff portals |
| `src/app/api` | the donations and payments API |
| `src/app/media` | serves uploaded pictures |
| `src/lib/auth` | sessions, sign-in limits, roles and permissions (`permissions.ts`), audit log, first-run setup |
| `src/lib/data` | records (`db.ts`), saving to disk or Redis (`persist.ts`), donations, reports |
| `src/lib/content` | events, dates, news, announcements, pictures (`store.ts`), what the public pages show (`public.ts`) |
| `src/lib/payments` | the payment layer: provider interface and PayChangu |
| `src/components` | page building blocks; `dash/` is shared by the staff and member portals |
| `src/instrumentation.ts` | loads saved data from Redis when a server starts |
| `src/proxy.ts` | sends signed-out visitors of `/account` and `/admin` to sign-in |

Built with Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, zod and iron-session.
