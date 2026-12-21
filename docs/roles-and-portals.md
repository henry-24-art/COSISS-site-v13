# Roles and portals

Everyone has one account. What they see after signing in depends on their membership and on the staff roles an
admin gives them.

## Signing up

| Who | Where | Signs in with |
| --- | --- | --- |
| MUBAS students | `/sign-up` | registration number (for example `BCS/25/044`), or email |
| Everyone else (alumni, staff, friends of the society) | `/sign-up/associate` | a username they choose, or email |

The sign-in box is labelled "Username" but takes a registration number, username or email. After five wrong passwords
in 15 minutes, the account and the connection are paused for 15 minutes.

New accounts are asked to verify their email. Email sending isn't connected yet, so the link is written to the server
log (`[email] Verification link for ...`); see [deploy-vercel.md](deploy-vercel.md) for finding it on Vercel.

## The member portal (`/account`)

Every signed-in person has it.

| Page | What's there |
| --- | --- |
| Overview | announcements for members, what to do next (verify email, finish profile, apply, pay), upcoming events and dates, latest news |
| Invoices and payments | membership invoices, what's paid, how to pay the Treasurer |
| Member benefits | locked until membership is paid |
| Events | book a place; members-only events are locked for non-members |
| Calendar | public and members-only dates |
| Tickets | confirmed bookings with a QR code for check-in |
| Profile | phone, programme, department, year of study |
| Security | sign out of all devices |

### Membership, step by step

1. The person finishes their profile and clicks **Apply for membership** on the overview.
2. The site issues an invoice: **Membership 2026/27, MWK 5,000**, due in 14 days.
3. They pay the Treasurer (cash, bank or mobile money) and quote the invoice number.
4. The Treasurer opens the invoice and records the payment. The membership turns **Active** at once, member benefits
   and members-only events unlock, and the member card appears.

Membership states: Active, Renewal due, In grace, Lapsed, Pending payment, Alumni, Not a member. Only Active and Renewal
due count as members for locked features.

### Event bookings

- Free events: the place is confirmed straight away with a ticket (`TKT-00001`).
- Paid events: the booking waits for payment. The Treasurer records it under the event's **Bookings** tab, and the
  ticket is issued.
- Events set to "apply": people apply instead of booking, and their applications show under the event's **Bookings** tab.
- Members and non-members can have different prices. A full event refuses new bookings.
- The event's **Check-in** tab shows who has arrived. Marking arrivals at the door (scanning the ticket's QR code)
  is not built yet.

## Staff portals (`/admin`)

Staff roles are given on top of an account. The person keeps their member portal and gets a link to their staff
portal. Any number of people can hold the same role, and one person can hold several.

**To give a role:** as an admin or super admin, open **Member register**, open the person, then the **Roles** tab,
tick the roles and save. It takes effect immediately. Only a super admin can give or take the Super admin role, and
the last super admin can't be removed.

| Role | Portal name | For |
| --- | --- | --- |
| Events director | Events portal | events, bookings and check-in, the calendar |
| Publicity secretary | Publicity portal | announcements, news, pictures and the public gallery |
| Treasurer | Treasurer | money: dashboard, invoices, donations, recording payments, exports |
| Executive | Executive | everything the Events director and Publicity secretary do, plus analytics |
| Admin | Admin | members, applications, events and content, the website builder, analytics, roles, audit log |
| Super admin | Admin | everything |

Someone with more than one staff role sees a "Staff portal" with all their pages.

### What each role can do

| Permission | Events director | Publicity secretary | Treasurer | Executive | Admin | Super admin |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Create and publish events, see bookings | ✓ | | | ✓ | ✓ | ✓ |
| Publish calendar dates | ✓ | | | ✓ | ✓ | ✓ |
| Post news and announcements | | ✓ | | ✓ | ✓ | ✓ |
| Upload pictures and run the gallery | | ✓ | | ✓ | ✓ | ✓ |
| See the member register and applications | | | ✓ | | ✓ | ✓ |
| Export members | | | | | ✓ | ✓ |
| See finance, invoices and donations | | | ✓ | | | ✓ |
| Record cash, bank and mobile money payments | | | ✓ | | | ✓ |
| Void invoices | | | ✓ | | ✓ | ✓ |
| See analytics | | | ✓ | ✓ | ✓ | ✓ |
| See the audit log | | | | | ✓ | ✓ |
| Manage users and roles | | | | | ✓ | ✓ |
| Edit the website in the builder | | | | | ✓ | ✓ |

The source of truth is `src/lib/auth/permissions.ts`; **Admin > Roles and permissions** shows the same table live,
with who holds each staff role. Each portal shows only the pages its roles allow, and the server refuses the rest
even if someone types the address.

### Staff pages

| Page | Needs |
| --- | --- |
| Dashboard | any staff role; shows the to-do list for that person's roles |
| Member register, Applications | see the member register |
| Events (Overview, Edit, Bookings, Check-in) | events |
| Calendar | calendar dates |
| Announcements, News | news and announcements |
| Pictures and gallery | pictures |
| Treasurer dashboard, Invoices, Donations | finance |
| Analytics | analytics |
| Website builder (`/builder`) | edit website pages and theme (Admin, Super admin) |
| Roles and permissions | manage users and roles |
| Audit log | audit log |

How to use the content pages: [content-manager.md](content-manager.md). Donations: [donations.md](donations.md).

## The audit log

Every sign-in (and failed attempt), sign-up, payment, role change, content change, upload, donation and export is
recorded with who, when, the connection's IP address and the device ("Chrome on Android"). Admins see it under
**Audit log**, and on each member's **Activity** tab. It keeps the latest 2,000 entries.
