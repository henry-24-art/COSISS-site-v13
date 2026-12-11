# Where the site saves things

The site starts empty and keeps everything people create: accounts, memberships, invoices, payments, bookings,
donations, website content, pictures and the audit log. It can save in two ways, and picks one by itself from its
settings.

| | On a computer or a server with a disk | On Vercel |
| --- | --- | --- |
| Records and content | JSON files in `.data/` (or the folder in `CONTENT_DIR`) | Upstash Redis, when `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`) are set |
| Pictures | `.data/media/` | Vercel Blob, when `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` is set |

Setting up the Vercel side: [deploy-vercel.md](deploy-vercel.md).

## The four documents

Everything except pictures is kept as four JSON documents. The code that owns each one is in brackets.

| Document | On disk | In Redis | Holds |
| --- | --- | --- | --- |
| records | `records.json` | `cosiss:doc:records` | accounts, invoices, payments, event bookings, membership applications, donations, reference counters (`src/lib/data/db.ts`) |
| content | `content.json` | `cosiss:doc:content` | events, calendar dates, news, announcements, picture details (`src/lib/content/store.ts`) |
| audit | `audit.json` | `cosiss:doc:audit` | the audit log (last 2,000 entries) and "sign out of all devices" counters (`src/lib/auth/store.ts`) |
| verify | `verify.json` | `cosiss:doc:verify` | email verification links not used yet (`src/lib/auth/verify.ts`) |

Passwords are never stored, only salted scrypt hashes. Verification links are stored as SHA-256 hashes.

Pictures are checked to be real images, stripped of metadata (such as GPS position) and saved as two WebP files:
`m<id>.webp` (1600 px wide) and `m<id>-640.webp` (640 px). Pages always load them through `/media/<file>`, which reads
from Blob or the disk, so the addresses don't change if storage does.

## How saving works

`src/lib/data/persist.ts` does all of it.

- Each server keeps the documents in memory, so pages read them instantly.
- A change schedules a save. Several changes in one request become one write of each changed document.
- **Disk:** the file is written to `name.json.tmp` and then renamed, so a crash can't leave half a file.
- **Redis:** each document has a version number (`cosiss:ver:<name>`) that goes up on every save. When a server
  starts (`src/instrumentation.ts`) it reads all four documents. Before handling a request it checks the four version
  numbers (one small request, at most every half second) and reloads only documents another copy of the site
  changed. A server never writes a document it hasn't read first, so a failed start can't wipe saved data.
- On Vercel, `after()` keeps the server running until the save has finished, even though the page was already sent.

### The one limit

When two copies of the site save the same document at the very same moment, the later save wins and the earlier
change is lost. For a society site this is rare: copies reload each other's changes on every request, and saves take
milliseconds. The Go API with Postgres planned in the TRD (section 3) replaces this layer and removes the limit.

## Backups

**On a computer:** copy the `.data/` folder (or `CONTENT_DIR`). That's the whole site's data, pictures included.
Stop the site first, or copy twice and keep the second copy.

**On Vercel:**

- Records and content: in the Upstash console (open the database from the Vercel **Storage** tab, then **Open in
  Upstash**), the **Data Browser** shows the `cosiss:doc:*` keys. Or, from any terminal with the database's REST URL
  and token (Vercel **Storage** > the database > **.env.local** tab):

  ```
  curl -s "$KV_REST_API_URL/get/cosiss:doc:records" -H "Authorization: Bearer $KV_REST_API_TOKEN" > records-backup.json
  ```

  Do the same for `content`, `audit` and `verify`. Each file holds `{"result": "<the document as text>"}`.
- Pictures: they stay in the Blob store until deleted from **Admin > Pictures and gallery**. The Blob page in the
  Storage tab lists and downloads them.

Treat backups like the live data: they contain members' names, emails and phone numbers.

## Starting again from nothing

- **On a computer:** stop the site and delete `.data/`.
- **On Vercel:** in the Upstash Data Browser, delete the eight `cosiss:doc:*` and `cosiss:ver:*` keys, then redeploy so
  every copy of the site forgets what it had in memory. Delete pictures from the Blob page if you want them gone too.

Either way, `/setup` opens again because no admin exists.

## Moving to another storage later

Each document is plain JSON, so moving means copying four documents and the picture files. When the Go API and
Postgres exist, these documents are what gets imported.
