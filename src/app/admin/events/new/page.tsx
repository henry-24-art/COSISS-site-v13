import { requireAdmin } from "../../../../lib/auth/dal";
import { content } from "../../../../lib/content/store";
import { PageHeader } from "../../../../components/dash/ui";
import { EventForm } from "../../../../components/admin/content-forms";
import { saveEventAction } from "../../content-actions";
import "../../../../components/events/events-brand.css";
/** Create an event (EVT-02, EVT-07). Saved as a draft or published straight away. */
export default async function NewEvent() {
  await requireAdmin("/admin/events/new", "events.manage");
  return (
    <div className="events-brand max-w-3xl space-y-8">
      <PageHeader crumbs={[{ href: "/admin/events", label: "Events" }]} title="New event" description="Published events appear on the website, the calendar and in the member portal." />
      <EventForm action={saveEventAction.bind(null, null)} media={content().media} />
    </div>
  );
}
