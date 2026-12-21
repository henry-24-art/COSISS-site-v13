# Running the website's content

Nothing on the website or in the member portal is sample content. Events, dates, news, announcements and pictures
appear only once someone with the right role publishes them, and they show at once, without a redeploy.

Who can do what: [roles-and-portals.md](roles-and-portals.md). In short, the **Events director** runs events and the
calendar, the **Publicity secretary** runs announcements, news and pictures, and the Executive, Admin and Super admin
can do both.

Every form keeps what you typed if something is wrong, and puts the message next to the field it's about. Every
save is written to the audit log.

## Events (Events director)

**Staff portal > Events > New event.**

| Field | Notes |
| --- | --- |
| Title, One-line summary, Full description | The summary shows in lists and on the calendar. |
| Starts, Ends, Venue | Malawi time. |
| Places | How many people can book. A full event refuses new bookings. |
| Member price, Non-member price (MWK) | Leave empty if free. |
| How people sign up | Book a place, or "Apply, and organisers accept". |
| Registration closes | Optional. |
| Members only | Locks the event for people whose membership isn't paid. |
| Banner image | Pick one from the picture library, or upload a new one here. |

**Publish** puts it on the homepage, the public calendar (`/calendar`) and every member's Events page. **Save draft**
keeps it hidden. A published event can be unpublished again.

Each event has tabs:

- **Overview**: places taken, paid and checked in.
- **Edit**: the same form.
- **Bookings**: who booked or applied. The Treasurer records ticket payments here.
- **Check-in**: how many ticket holders have arrived, and who. Marking people as arrived at the door (by scanning
  the QR code on their ticket) is not built yet.

## Calendar dates (Events director)

**Staff portal > Calendar.** For dates that aren't events: exams, breaks, meetings, deadlines.

- **What is it?**: for example "Semester 1 exams" or "Executive meeting".
- **Type**: Academic calendar, Exams, Holiday or break, Meeting, Deadline, Other.
- **First day, Last day**: leave the last day empty for a single day.
- **Who sees it**: **Everyone** (website calendar and member portal) or **Members only** (member portal only).

## Announcements (Publicity secretary)

**Staff portal > Announcements.** Short notices, such as "Venue change for Friday's workshop".

- **Who sees it**: **Members only** shows it on the member portal overview. **Everyone** also puts it on the website's
  homepage.
- **Take it down after**: a date after which it disappears by itself. Leave empty to keep it up until removed.
- Publish or save as draft. Edit or delete from the list.

## News (Publicity secretary)

**Staff portal > News > New article.**

- **Title** (5 to 140 characters) and **Category**: General, Events, Opportunities, Seminars, Job openings.
- **Summary**: one or two sentences for the homepage and lists.
- **Article**: plain text. Leave an empty line between paragraphs.
- **Cover image**: from the library or a new upload.

Published articles show in the homepage News section and at `/news/<title-of-the-article>`. Members also see the
latest on their overview.

## Pictures and the gallery (Publicity secretary)

**Staff portal > Pictures and gallery.**

1. Choose a JPG, PNG, WebP or AVIF file. Phone photos are fine: anything over 3.5 MB is made smaller in the browser
   before it uploads.
2. **Describe the image** in a few words, for people using screen readers ("Students presenting at the 2026
   hackathon").
3. Tick **Show in the photo gallery** to put it on the public gallery page (`/gallery`), with an optional caption.

The site checks the file really is an image, removes hidden details such as the GPS position, turns the right way
up, and keeps a 1600 px and a 640 px version.

From the library you can change the description, caption and gallery setting. An image can't be deleted while a
news article or event uses it as a cover or banner, or while it's in the gallery; the page says where it's used.

## The website itself (Admin, Super admin)

**Staff portal > Website builder.** The words, pictures, pages, menu and colours around all of the above: see
[website-builder.md](website-builder.md).

## Where things appear

| Content | Website | Member portal |
| --- | --- | --- |
| Published events | homepage Events section, `/calendar` | Events, Calendar, overview |
| Calendar dates for everyone | `/calendar` | Calendar, overview |
| Calendar dates for members | | Calendar, overview |
| Announcements for everyone | homepage | overview |
| Announcements for members | | overview |
| News | homepage News section, `/news/...` | overview |
| Gallery pictures | `/gallery` | |
