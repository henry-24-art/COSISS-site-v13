# Donations and payments API

The Donate page (`/donate`) uses this API itself, so anything else (a mobile app, another site, a kiosk) can use it
the same way. All bodies are JSON. Amounts are whole Malawi kwacha (MWK). Times are Malawi time (UTC+2).

## How payment works

There are two modes, chosen by the server's environment:

| Mode | When | What the donor does |
| --- | --- | --- |
| Pay the Treasurer | `PAYCHANGU_SECRET_KEY` is not set (today) | Gets a reference such as `DON-2026-00001` and pays the Treasurer in cash or by mobile money. The Treasurer records it under **Staff portal > Donations**. |
| Online (PayChangu) | `PAYCHANGU_SECRET_KEY` is set | Is sent to PayChangu's hosted checkout (Airtel Money, TNM Mpamba, card). The site confirms the payment with PayChangu and marks the donation paid. |

The code for the provider sits behind one interface (`src/lib/payments/provider.ts`), with PayChangu in
`src/lib/payments/paychangu.ts`. Another gateway can be added there without touching the pages or the API.

## Endpoints

### `POST /api/donations`: start a donation

No account needed. Limited to 10 per connection every 15 minutes.

Request:

```json
{
  "name": "Thandiwe Phiri",
  "phone": "0991 234 567",
  "donorType": "non_student",
  "occupation": "Lecturer",
  "amount": 10000
}
```

| Field | Rules |
| --- | --- |
| `name` | 2 to 80 characters |
| `phone` | Malawi numbers as `0991234567` or `+265991234567` (spaces allowed); other countries with their `+` code. Saved as `+265...` |
| `donorType` | `"student"` or `"non_student"` |
| `occupation` | Optional, up to 80 characters, kept only for `non_student` |
| `amount` | Whole kwacha, from 500 to 5,000,000 |

`201 Created`:

```json
{
  "donation": { "ref": "DON-2026-00001", "status": "pending", "amount": 10000, "currency": "MWK",
                "createdAt": "2026-12-11T12:52", "paidAt": null, "provider": "paychangu" },
  "checkoutUrl": "https://checkout.paychangu.com/...",
  "statusUrl": "https://<site>/api/donations/DON-2026-00001",
  "thanksUrl": "https://<site>/donate/thanks?ref=DON-2026-00001"
}
```

Online mode: send the donor to `checkoutUrl`. Pay-the-Treasurer mode: `checkoutUrl` is `null`, `provider` is
`"manual"`, and an `instructions` string says how to pay; show it with the reference.

Errors (always `{ "error": { "code", "message", "field"? } }`):

| Status | `code` | When |
| --- | --- | --- |
| 400 | `invalid` | A field is wrong; `field` names it and `message` is ready to show |
| 400 | `invalid_json` | The body isn't JSON |
| 429 | `rate_limited` | Too many donations from one connection |
| 502 | `provider_unavailable` | PayChangu couldn't start a checkout; the donation is marked `failed` |

### `GET /api/donations/{ref}`: where a donation stands

Public, so it returns no name or phone number. For a pending online donation it asks PayChangu first, so polling
this also settles a payment whose webhook went missing.

```json
{ "donation": { "ref": "DON-2026-00001", "status": "paid", "amount": 10000, "currency": "MWK",
                "createdAt": "2026-12-11T12:52", "paidAt": "2026-12-11T12:55", "provider": "paychangu" } }
```

`status` is one of `pending`, `paid`, `failed` (not completed at checkout), `cancelled` (by the Treasurer).
`404 not_found` for an unknown reference.

### `POST /api/payments/webhook`: PayChangu webhook

Set `https://<site>/api/payments/webhook` as the webhook URL in the PayChangu dashboard, and its webhook secret
as `PAYCHANGU_WEBHOOK_SECRET`.

- The `Signature` header must be the HMAC-SHA256 (hex) of the raw body with the webhook secret, or the answer is `401`.
- The payment is then re-checked with PayChangu's verify endpoint before anything changes. A donation is only marked
  paid when PayChangu says `success` and the reference, currency (MWK) and amount (at least the amount asked) match.
  Anything else is left pending with a note for the Treasurer.
- `200` once handled (also for references the site doesn't know, so PayChangu stops retrying), `502` if PayChangu
  couldn't be reached to re-check, so it retries later. Repeated webhooks are safe: a donation is only paid once.

### `GET` or `POST /api/payments/return/{ref}`: back from checkout

Used as both `callback_url` and `return_url` when the checkout is created. It re-checks the payment with PayChangu,
then sends the donor to `/donate/thanks?ref=...`. You don't call it yourself.

## Switching on PayChangu

1. In the PayChangu dashboard, copy the secret key and the webhook secret, and set the webhook URL above.
2. Set these on the server and restart it (on Vercel: **Settings** > **Environment Variables**, then redeploy; see
   [deploy-vercel.md](deploy-vercel.md)):

```
PAYCHANGU_SECRET_KEY=sk_live_...
PAYCHANGU_WEBHOOK_SECRET=...
SITE_URL=https://cosiss.example   # the site's public address, used in the checkout's return links
```

3. Make a small test donation. It should appear under **Staff portal > Donations** as paid, and as income
   under "Donations" on the Treasurer dashboard.

`PAYCHANGU_API_URL` (default `https://api.paychangu.com`) only needs setting for a test double.

## Where donations show up

- **Staff portal > Donations** (Treasurer and Super admin): every donation with name, phone, student or not,
  amount and status. Record cash, bank or direct mobile money, cancel pledges that never came, export CSV.
  How the Treasurer uses it: [donations.md](donations.md).
- **Treasurer dashboard**: paid donations count as income, under the source "Donations".
- **Audit log**: donations started, paid online, recorded, cancelled and exported.
