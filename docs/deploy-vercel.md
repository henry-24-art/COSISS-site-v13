# Putting the site online with Vercel

This puts the site at an address such as `https://cosiss-site-v13.vercel.app`, and updates it every time new code is
pushed to the `main` branch on GitHub. Allow about 20 minutes the first time.

You need:

- the GitHub account that holds the code (`henry-24-art/COSISS-site-v13`);
- a Vercel account. Sign up at [vercel.com](https://vercel.com) with **Continue with GitHub**, so Vercel can see the repo.

Everything below is done in the Vercel website. Nothing needs installing on your computer.

## Why the site needs two storage services on Vercel

Vercel runs the site on servers that start and stop by themselves and don't keep files. So the site saves to two
services instead of its own disk (see [storage.md](storage.md)):

| Service | Keeps | Cost |
| --- | --- | --- |
| **Upstash for Redis** (a database) | accounts, memberships, invoices, payments, bookings, donations, news, events, calendar, announcements, the audit log | free plan |
| **Vercel Blob** (file storage) | uploaded pictures | free allowance on the Hobby plan |

Both are added from the project's **Storage** tab, and Vercel fills in their settings for you.

## Step 1. Make a session secret

The site needs one secret, `SESSION_PASSWORD`, to protect sign-in cookies. It must be **at least 32 random
characters**. Use a password generator (for example the one in your password manager, set to 40 characters, letters
and numbers), or on a computer with Git Bash or a Mac/Linux terminal run:

```
openssl rand -base64 32
```

Keep it somewhere safe. Don't put it in GitHub, a chat or an email.

Also choose a **setup code**: any word or number you like, such as `cosiss-start-2026`. You type it once, at `/setup`,
to create the first admin account.

## Step 2. Import the project

1. In Vercel, click **Add New** > **Project**.
2. Under **Import Git Repository**, find `COSISS-site-v13` and click **Import**.
   (If it isn't listed, click **Adjust GitHub App Permissions** and allow Vercel to see that repo.)
3. Leave **Framework Preset** as **Next.js** and leave the build settings as they are.
4. Open **Environment Variables** and add:

   | Key | Value |
   | --- | --- |
   | `SESSION_PASSWORD` | the secret from step 1 |
   | `SETUP_CODE` | the setup code from step 1 |

5. Click **Deploy** and wait for it to finish (2 to 4 minutes). The site works now, but doesn't keep anything yet:
   the admin pages say so in a yellow box. Steps 3 and 4 fix that.

## Step 3. Add the database (Upstash for Redis)

1. Open the project, then the **Storage** tab.
2. Click **Create Database** (or **Browse Marketplace**), choose **Upstash**, then **Upstash for Redis**, and continue.
3. Choose the **Free** plan. For the region, pick the one closest to where the site runs (see "Faster pages" below;
   if you're unsure, choose **Frankfurt, Germany (eu-central-1)**).
4. Give it a name such as `cosiss-db` and create it.
5. When asked, **connect it to this project** for all environments (Production, Preview, Development).

Vercel now adds the database's settings (`KV_REST_API_URL`, `KV_REST_API_TOKEN` and a few others) to the project.
You don't copy anything by hand.

## Step 4. Add picture storage (Vercel Blob)

1. In the same **Storage** tab, click **Create Database** again and choose **Blob**.
2. Name it `cosiss-pictures`. If it asks for access, choose **Public** (Private also works: pictures are then served
   through the site).
3. Create it and **connect it to this project** for all environments.

## Step 5. Tell the site its address

1. Go to **Settings** > **Domains** and note the address Vercel gave the site, such as `cosiss-site-v13.vercel.app`.
2. Go to **Settings** > **Environment Variables** and add:

   | Key | Value |
   | --- | --- |
   | `SITE_URL` | `https://` followed by that address, for example `https://cosiss-site-v13.vercel.app` |

   This is used in links the site sends people back to (payment checkout, email links).

## Step 6. Redeploy

Settings only take effect on a new deployment. Open **Deployments**, click the three dots on the newest one, and choose
**Redeploy**. (Pushing new code to GitHub also redeploys.)

When it's done, open the site's address. Then open **`/admin`** after step 7: the yellow storage warnings should be gone.

## Step 7. Create the first admin

1. Open `https://<your-site>/setup`.
2. Type the setup code from step 1, then the owner's name, username, email and password.
3. You're signed in as the **super admin**. `/setup` closes for good once that account exists.

If you didn't set `SETUP_CODE`, the site prints a code in its log instead: open the project in Vercel, then **Logs**,
and search for `[setup]`.

Next, give people their roles: see [roles-and-portals.md](roles-and-portals.md).

## Every day after that

- **Updating the site:** push to `main` on GitHub and Vercel deploys it by itself in a few minutes. A push to another
  branch makes a separate preview address, which is handy for checking changes first.
- **Email verification links:** email sending isn't connected yet, so new members' verification links are written to
  the log. Open **Logs** in Vercel and search for `[email]` to find a person's link. Members can also ask for a new
  link from their dashboard.
- **Logs:** **Logs** in the Vercel project shows what the site printed, including `[data]` messages about saving.

## If the admin forgets their password

Email isn't connected yet, so "Forgot password" can't send a link. A super admin can reset their own password with a
recovery code instead:

1. In Vercel, **Settings** > **Environment Variables**, add `ADMIN_RECOVERY_CODE` (type Secret, Production) with a
   long random value, at least 12 characters.
2. Redeploy, and wait for **Ready**.
3. Open `https://<your-site>/recover`, enter the code, leave the username empty (or type it, if there's more than one
   super admin), and choose a new password. The page shows the username and signs you in. Every other session of
   that account is signed out.
4. Remove `ADMIN_RECOVERY_CODE` from Vercel and redeploy, so the page is switched off again.

You can always sign in with your email instead of your username.

## Optional: your own domain

**Settings** > **Domains** > **Add**, type the domain (for example `cosiss.mubas.ac.mw`), and add the DNS record Vercel
shows at whoever manages that domain. Then change `SITE_URL` to the new address and redeploy.

## Optional: faster pages

Vercel runs the site in Washington, USA unless told otherwise, and each page asks the database for changes. For
visitors in Malawi it's quicker when both sit in Europe:

1. **Settings** > **Functions** > **Function Region**: choose **Frankfurt, Germany (fra1)**, save.
2. Create the Upstash database in **Frankfurt (eu-central-1)** (step 3). A database's region can't be changed later,
   so decide this before the site has real data.
3. Redeploy.

## Optional: online payments (PayChangu)

Until these are set, donors are told to pay the Treasurer. To switch on PayChangu checkout:

1. In the PayChangu dashboard, set the webhook URL to `https://<your-site>/api/payments/webhook`, and copy the secret
   key and the webhook secret.
2. In Vercel, **Settings** > **Environment Variables**, add `PAYCHANGU_SECRET_KEY` and `PAYCHANGU_WEBHOOK_SECRET`.
3. Redeploy, then make a small test donation.

Details: [payments-api.md](payments-api.md).

## All the settings

| Key | Needed | Set by | What it does |
| --- | --- | --- | --- |
| `SESSION_PASSWORD` | Yes | you | Protects sign-in cookies. 32+ random characters. Changing it signs everyone out. |
| `SETUP_CODE` | Recommended | you | The code `/setup` asks for. Can be removed once the first admin exists. |
| `ADMIN_RECOVERY_CODE` | Only when needed | you | Switches on `/recover` to reset a super admin's password. Remove it afterwards. |
| `SITE_URL` | Yes | you | The site's public address, with `https://`. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Yes | Vercel, when Upstash is connected | The database. (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too.) |
| `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` | Yes, for pictures | Vercel, when Blob is connected | Picture storage. |
| `PAYCHANGU_SECRET_KEY`, `PAYCHANGU_WEBHOOK_SECRET` | No | you | Online donations through PayChangu. |

Keep every value in Vercel only. The repo has `.env.example` with the names and no values; never commit a real `.env`.

## Good to know

- **Big photos:** Vercel refuses uploads over 4.5 MB, so the admin pages shrink any photo over 3.5 MB in the browser
  before sending it. Nothing visible is lost: the site resizes every picture to 1600 pixels wide anyway.
- **More than one copy of the site:** when it's busy, Vercel may run several copies at once. They share the database
  and pick up each other's changes on the next page load. Public pages can take up to a minute to show a change on
  every copy. If two people save at the very same moment, the later save can overwrite the other one; the Go API
  and Postgres planned in the TRD remove that limit.
- **Hobby (free) plan:** it's meant for non-commercial projects. Check Vercel's fair use guidelines, or use the Pro
  plan, if the society's use grows.
- **If something isn't saved:** the admin pages show a yellow box when the database or picture storage isn't
  connected. Check the **Storage** tab, make sure both are connected to this project, and redeploy.
