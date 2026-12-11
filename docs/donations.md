# Donations

Anyone can give to COSISS at `/donate` (the **Donate** link in the menu and footer), with or without an account.

## What the donor does

The form asks for:

- full name;
- phone number (Malawi numbers such as `0991 234 567`; other countries with their `+` code);
- whether they're a student, and if not, what they do (optional);
- the amount: tap 2,000, 5,000, 10,000 or 20,000, or type any amount from MWK 500 to MWK 5,000,000.

Then it depends on whether online payment is switched on:

| | Pay the Treasurer (now) | Online with PayChangu (once switched on) |
| --- | --- | --- |
| Donor sees | a reference such as `DON-2026-00001` and how to pay the Treasurer | PayChangu's checkout (Airtel Money, TNM Mpamba, card) |
| Becomes paid when | the Treasurer records the payment | PayChangu confirms it; the site checks the amount and reference itself |
| Thank-you page | shows the reference and how to pay | shows paid, still waiting, or not completed |

Switching PayChangu on: [deploy-vercel.md](deploy-vercel.md#optional-online-payments-paychangu) and
[payments-api.md](payments-api.md#switching-on-paychangu).

## What the Treasurer does

**Staff portal > Donations** (Treasurer and Super admin).

- The list shows every donation: reference, name, phone, student or not, amount, how it's being paid and its status
  (waiting, paid, not completed, cancelled). Filter by status or by students and others, or search by name, phone or reference.
- **Record a payment** when a donor pays in cash, by bank or by mobile money: choose how it was paid and save. The
  donation turns paid and a payment record is made (`CASH-`, `BNK-` or `MM-` followed by a number).
- **Cancel** a pledge that never came.
- **Export CSV** for the whole list or the current filter.

The **Dashboard** to-do list shows donations waiting to be recorded. Paid donations count as income on the
**Treasurer dashboard** under the source "Donations", next to membership and event tickets.

If an online payment came back with the wrong amount or reference, the donation stays waiting with a note
explaining why, for the Treasurer to check.

## Privacy

Names and phone numbers are only visible to the Treasurer and Super admin. The public status address
(`/api/donations/{ref}`) returns only the reference, amount, status and dates. Every donation started, paid,
recorded, cancelled and exported is in the audit log.

## For developers

The page runs on a small JSON API that other apps can use too: [payments-api.md](payments-api.md).
