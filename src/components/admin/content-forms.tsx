"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import type { FormState } from "../../app/admin/content-actions";
import { DATE_KINDS, NEWS_CATEGORIES, mediaUrl, type Announcement, type CalendarDay, type MediaItem, type NewsPost } from "../../lib/content/types";
import type { EventRecord } from "../../lib/auth/user";
import { btn } from "../dash/ui";
import { useShrinkImages } from "./shrink-images";

/** Forms for the content manager. Plain labelled fields, the error next to the field it is about, values kept on error. */

type Action = (state: FormState, fd: FormData) => Promise<FormState>;
const input = "h-11 w-full rounded-md border border-input bg-background px-3 text-[0.95rem] outline-none transition-colors focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20 aria-invalid:border-destructive";
const area = "w-full rounded-md border border-input bg-background px-3 py-2.5 text-[0.95rem] leading-relaxed outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20 aria-invalid:border-destructive";

function Field({ name, label, hint, state, children }: { name: string; label: string; hint?: string; state: FormState; children: React.ReactNode }) {
  const err = state?.field === name ? state.error : undefined;
  return (
    <div className="space-y-1.5" data-invalid={err ? "" : undefined}>
      <label htmlFor={name} className="block text-sm font-semibold">{label}</label>
      {children}
      {hint && !err && <p id={`${name}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {err && <p id={`${name}-err`} role="alert" className="text-sm font-medium text-destructive">{err}</p>}
    </div>
  );
}

const inv = (state: FormState, name: string) => (state?.field === name ? { "aria-invalid": true, "aria-describedby": `${name}-err` } : {});

function FormError({ state }: { state: FormState }) {
  if (!state?.error || state.field) return null;
  return <p role="alert" className="border-l-[3px] border-destructive py-2 pl-3 text-sm font-medium text-destructive">{state.error}</p>;
}

function Submit({ pending, children, intent, variant = "gold" }: { pending: boolean; children: React.ReactNode; intent?: string; variant?: keyof typeof btn }) {
  return (
    <button type="submit" name="intent" value={intent} disabled={pending} className={btn[variant]}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{children}
    </button>
  );
}

/** Pick an image from the library, or upload a new one with its description. */
export function ImagePicker({ name, label, media, current, state }: { name: string; label: string; media: MediaItem[]; current: string | null; state: FormState }) {
  const [chosen, setChosen] = useState(state?.values?.[name] ?? current ?? "");
  const [mode, setMode] = useState<"library" | "upload">(media.length ? "library" : "upload");
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="flex gap-4 text-sm">
        {(["library", "upload"] as const).map((m) => (
          <label key={m} className="flex cursor-pointer items-center gap-2">
            <input type="radio" name={`${name}Mode`} checked={mode === m} onChange={() => setMode(m)} className="accent-[#315caa]" />
            {m === "library" ? `From the library (${media.length})` : "Upload a new image"}
          </label>
        ))}
      </div>
      {mode === "library" ? (
        media.length === 0 ? <p className="text-sm text-muted-foreground">The library is empty. Upload a new image instead.</p> : (
          <div role="radiogroup" aria-label={label} className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
            <label className={`grid aspect-[4/3] cursor-pointer place-items-center border text-xs font-semibold ${chosen === "" ? "border-2 border-primary text-primary" : "text-muted-foreground"}`}>
              <input type="radio" name={name} value="" checked={chosen === ""} onChange={() => setChosen("")} className="sr-only" />No image
            </label>
            {media.map((m) => (
              <label key={m.id} className={`relative cursor-pointer border ${chosen === m.id ? "border-2 border-primary" : ""}`} title={m.alt}>
                <input type="radio" name={name} value={m.id} checked={chosen === m.id} onChange={() => setChosen(m.id)} className="sr-only" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.id, "small")} alt={m.alt} className="aspect-[4/3] w-full object-cover" />
              </label>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name={`${name}File`} label="Image file" hint="JPG, PNG, WebP or AVIF. It is resized for the web." state={state}>
            <input id={`${name}File`} name={`${name}File`} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="block w-full text-sm file:mr-3 file:h-10 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-4 file:font-semibold file:text-primary-foreground" {...inv(state, `${name}File`)} />
          </Field>
          <Field name={`${name}Alt`} label="Describe the image" hint="For people who can't see it, for example: Students presenting at the 2026 hackathon." state={state}>
            <input id={`${name}Alt`} name={`${name}Alt`} className={input} defaultValue={state?.values?.[`${name}Alt`]} {...inv(state, `${name}Alt`)} />
          </Field>
          <input type="hidden" name={name} value={current ?? ""} />
        </div>
      )}
    </fieldset>
  );
}

export function UploadForm({ action }: { action: Action }) {
  const [state, run, busy] = useActionState(action, null);
  const { onSubmit, preparing } = useShrinkImages(run);
  const pending = busy || preparing;
  return (
    <form action={run} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-start">
      <Field name="file" label="Image file" hint="JPG, PNG, WebP or AVIF. Large photos are made smaller before they upload." state={state}>
        <input id="file" name="file" type="file" required accept="image/jpeg,image/png,image/webp,image/avif" className="block w-full text-sm file:mr-3 file:h-10 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-4 file:font-semibold file:text-primary-foreground" {...inv(state, "file")} />
      </Field>
      <Field name="alt" label="Describe the image" hint="Shown to people using screen readers, and when the image can't load." state={state}>
        <input id="alt" name="alt" className={input} defaultValue={state?.values?.alt} {...inv(state, "alt")} />
      </Field>
      <div className="md:pt-7"><Submit pending={pending}>{pending ? "Uploading" : "Upload"}</Submit></div>
      <div className="grid gap-4 md:col-span-3 md:grid-cols-[auto_1fr] md:items-center">
        <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="gallery" defaultChecked={state?.values?.gallery === "on"} className="size-5 accent-[#d4a62a]" /> Show in the photo gallery</label>
        <label className="sr-only" htmlFor="caption">Caption</label>
        <input id="caption" name="caption" placeholder="Caption for the gallery (optional)" className={input} defaultValue={state?.values?.caption} />
      </div>
      <div className="md:col-span-3"><FormError state={state} /></div>
    </form>
  );
}

export function NewsForm({ action, media, post }: { action: Action; media: MediaItem[]; post?: NewsPost }) {
  const [state, run, busy] = useActionState(action, null);
  const { onSubmit, preparing } = useShrinkImages(run);
  const pending = busy || preparing;
  const v = (k: keyof NewsPost) => state?.values?.[k] ?? (post?.[k] as string | undefined) ?? "";
  return (
    <form action={run} onSubmit={onSubmit} className="space-y-6" key={state ? JSON.stringify(state.values) : "new"}>
      <FormError state={state} />
      <Field name="title" label="Title" state={state}><input id="title" name="title" className={`${input} h-12 text-lg font-semibold`} defaultValue={v("title")} {...inv(state, "title")} /></Field>
      <div className="grid gap-6 sm:grid-cols-[14rem_1fr]">
        <Field name="category" label="Category" state={state}>
          <select id="category" name="category" className={input} defaultValue={v("category") || "general"}>
            {Object.entries(NEWS_CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field name="excerpt" label="Summary" hint="One or two sentences. Shown on the homepage and in lists." state={state}>
          <input id="excerpt" name="excerpt" className={input} defaultValue={v("excerpt")} {...inv(state, "excerpt")} />
        </Field>
      </div>
      <Field name="body" label="Article" hint="Leave an empty line between paragraphs." state={state}>
        <textarea id="body" name="body" rows={12} className={area} defaultValue={v("body")} {...inv(state, "body")} />
      </Field>
      <ImagePicker name="cover" label="Cover image" media={media} current={post?.coverId ?? null} state={state} />
      <div className="flex flex-wrap gap-2 border-t pt-5">
        <Submit pending={pending} intent="publish">{post?.status === "published" ? "Save and keep published" : "Publish"}</Submit>
        <Submit pending={pending} intent="draft" variant="outline">{post?.status === "published" ? "Unpublish, keep as draft" : "Save draft"}</Submit>
      </div>
    </form>
  );
}

export function EventForm({ action, media, event }: { action: Action; media: MediaItem[]; event?: EventRecord }) {
  const [state, run, busy] = useActionState(action, null);
  const { onSubmit, preparing } = useShrinkImages(run);
  const pending = busy || preparing;
  const v = (k: keyof EventRecord) => { const s = state?.values?.[k]; if (s !== undefined) return s; const e = event?.[k]; return e === null || e === undefined ? "" : String(e); };
  return (
    <form action={run} onSubmit={onSubmit} className="space-y-6" key={state ? JSON.stringify(state.values) : "new"}>
      <FormError state={state} />
      <Field name="title" label="Title" state={state}><input id="title" name="title" className={`${input} h-12 text-lg font-semibold`} defaultValue={v("title")} {...inv(state, "title")} /></Field>
      <Field name="summary" label="One-line summary" hint="Shown in lists and on the calendar." state={state}><input id="summary" name="summary" className={input} defaultValue={v("summary")} {...inv(state, "summary")} /></Field>
      <Field name="description" label="Full description" state={state}><textarea id="description" name="description" rows={6} className={area} defaultValue={v("description")} /></Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="date" label="Starts" state={state}><input id="date" name="date" type="datetime-local" className={input} defaultValue={v("date")} {...inv(state, "date")} /></Field>
        <Field name="endTime" label="Ends" state={state}><input id="endTime" name="endTime" type="datetime-local" className={input} defaultValue={v("endTime")} {...inv(state, "endTime")} /></Field>
        <Field name="venue" label="Venue" state={state}><input id="venue" name="venue" className={input} defaultValue={v("venue")} {...inv(state, "venue")} /></Field>
        <Field name="deadline" label="Registration closes" state={state}><input id="deadline" name="deadline" type="date" className={input} defaultValue={v("deadline")} {...inv(state, "deadline")} /></Field>
        <Field name="capacity" label="Places" state={state}><input id="capacity" name="capacity" inputMode="numeric" className={input} defaultValue={v("capacity")} {...inv(state, "capacity")} /></Field>
        <Field name="mode" label="How people sign up" state={state}>
          <select id="mode" name="mode" className={input} defaultValue={v("mode") || "register"}>
            <option value="register">Book a place straight away</option>
            <option value="apply">Apply, and organisers accept</option>
          </select>
        </Field>
        <Field name="priceMember" label="Member price (MWK)" hint="Leave empty if free." state={state}><input id="priceMember" name="priceMember" inputMode="numeric" className={input} defaultValue={v("priceMember")} {...inv(state, "priceMember")} /></Field>
        <Field name="priceNonMember" label="Non-member price (MWK)" hint="Leave empty if free." state={state}><input id="priceNonMember" name="priceNonMember" inputMode="numeric" className={input} defaultValue={v("priceNonMember")} {...inv(state, "priceNonMember")} /></Field>
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold">
        <input type="checkbox" name="membersOnly" defaultChecked={state?.values ? state.values.membersOnly === "on" : !!event?.membersOnly} className="size-5 accent-[#d4a62a]" />
        Members only
      </label>
      <ImagePicker name="banner" label="Banner image" media={media} current={event?.bannerId ?? null} state={state} />
      <div className="flex flex-wrap gap-2 border-t pt-5">
        <Submit pending={pending} intent="publish">{event?.status === "published" ? "Save and keep published" : "Publish"}</Submit>
        <Submit pending={pending} intent="draft" variant="outline">{event?.status === "published" ? "Unpublish, keep as draft" : "Save draft"}</Submit>
      </div>
    </form>
  );
}

export function DateForm({ action, day }: { action: Action; day?: CalendarDay }) {
  const [state, run, pending] = useActionState(action, null);
  const v = (k: keyof CalendarDay) => state?.values?.[k] ?? (day?.[k] as string | null | undefined) ?? "";
  return (
    <form action={run} className="space-y-5" key={state ? JSON.stringify(state.values) : "new"}>
      <FormError state={state} />
      <Field name="title" label="What is it?" hint="For example: Semester 1 exams, Mid-semester break, Executive meeting." state={state}>
        <input id="title" name="title" className={input} defaultValue={v("title")} {...inv(state, "title")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="date" label="First day" state={state}><input id="date" name="date" type="date" className={input} defaultValue={v("date")} {...inv(state, "date")} /></Field>
        <Field name="endDate" label="Last day" hint="Leave empty for a single day." state={state}><input id="endDate" name="endDate" type="date" className={input} defaultValue={v("endDate")} {...inv(state, "endDate")} /></Field>
        <Field name="kind" label="Type" state={state}>
          <select id="kind" name="kind" className={input} defaultValue={v("kind") || "academic"}>{Object.entries(DATE_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </Field>
        <Field name="audience" label="Who sees it" state={state}>
          <select id="audience" name="audience" className={input} defaultValue={v("audience") || "public"}>
            <option value="public">Everyone</option>
            <option value="members">Members only</option>
          </select>
        </Field>
      </div>
      <Field name="note" label="Note (optional)" state={state}><input id="note" name="note" className={input} defaultValue={v("note")} /></Field>
      <div className="flex flex-wrap gap-2">
        <Submit pending={pending} intent="publish">{day ? "Save" : "Add to calendar"}</Submit>
        <Submit pending={pending} intent="draft" variant="outline">Save as draft</Submit>
      </div>
    </form>
  );
}

export function AnnouncementForm({ action, item }: { action: Action; item?: Announcement }) {
  const [state, run, pending] = useActionState(action, null);
  const v = (k: keyof Announcement) => state?.values?.[k] ?? (item?.[k] as string | null | undefined) ?? "";
  return (
    <form action={run} className="space-y-5" key={state ? JSON.stringify(state.values) : item?.id ?? "new"}>
      <FormError state={state} />
      <Field name="title" label="Title" hint="For example: Venue change for Friday's workshop." state={state}>
        <input id="title" name="title" className={input} defaultValue={v("title")} {...inv(state, "title")} />
      </Field>
      <Field name="body" label="Message" state={state}>
        <textarea id="body" name="body" rows={4} className={area} defaultValue={v("body")} {...inv(state, "body")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="audience" label="Who sees it" hint="Everyone also puts it on the website." state={state}>
          <select id="audience" name="audience" className={input} defaultValue={v("audience") || "members"}>
            <option value="members">Members only</option>
            <option value="public">Everyone</option>
          </select>
        </Field>
        <Field name="expires" label="Take it down after" hint="Leave empty to keep it up until you remove it." state={state}>
          <input id="expires" name="expires" type="date" className={input} defaultValue={v("expires")} {...inv(state, "expires")} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Submit pending={pending} intent="publish">{item ? "Save" : "Post announcement"}</Submit>
        <Submit pending={pending} intent="draft" variant="outline">Save as draft</Submit>
      </div>
    </form>
  );
}
