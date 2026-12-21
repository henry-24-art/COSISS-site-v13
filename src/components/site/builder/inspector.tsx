"use client";

import { useId, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImageOff, Plus, Trash2, Upload } from "lucide-react";
import { ACTIVITY_ICONS } from "../../home/activity-icons";
import { PHOTOS } from "../../../lib/home-content";
import { ICONS, STOCK_PHOTOS, type SiteImage } from "../../../lib/site/schema";
import { mediaUrl, type MediaItem } from "../../../lib/content/types";
import { builderUploadAction } from "../../../app/builder/actions";
import { LINK_TARGETS, type Field } from "./fields";

/** INSPECTOR controls. Each control edits one value of the draft and calls `onChange` with the new value; the
 *  builder handles saving, undo and the preview. */

export const inputCls = "w-full rounded-md border border-foreground/15 bg-background px-3 py-2 text-[14px] outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30";
const labelCls = "mb-1.5 block text-[12px] font-bold uppercase tracking-[0.06em] text-foreground/70";

type Value = unknown;
type Rec = Record<string, unknown>;

export function FieldList({ fields, value, onChange, media, onMediaAdded, error }: {
  fields: Field[]; value: Rec; onChange: (k: string, v: Value) => void; media: MediaItem[]; onMediaAdded: (m: MediaItem) => void; error?: string | null;
}) {
  return (
    <div className="space-y-5">
      {fields.map((f) => (
        <FieldControl key={f.k} field={f} value={value[f.k]} onChange={(v) => onChange(f.k, v)} media={media} onMediaAdded={onMediaAdded} error={error?.startsWith(`${f.k}`) ? error : null} />
      ))}
    </div>
  );
}

function FieldControl({ field: f, value, onChange, media, onMediaAdded, error }: {
  field: Field; value: Value; onChange: (v: Value) => void; media: MediaItem[]; onMediaAdded: (m: MediaItem) => void; error?: string | null;
}) {
  const id = useId();
  switch (f.type) {
    case "text":
      return (
        <div>
          <label htmlFor={id} className={labelCls}>{f.label}</label>
          <input id={id} className={inputCls} value={String(value ?? "")} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
          {f.hint && <p className="mt-1.5 text-[12px] text-muted-foreground">{f.hint}</p>}
        </div>
      );
    case "textarea":
      return (
        <div>
          <label htmlFor={id} className={labelCls}>{f.label}</label>
          <textarea id={id} rows={f.rows ?? 3} className={`${inputCls} resize-y leading-relaxed`} value={String(value ?? "")} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
          {f.hint && <p className="mt-1.5 text-[12px] text-muted-foreground">{f.hint}</p>}
        </div>
      );
    case "link":
      return <LinkControl label={f.label} hint={f.hint} value={(value as { label: string; href: string }) ?? { label: "", href: "" }} onChange={onChange} />;
    case "image":
      return <ImageControl label={f.label} hint={f.hint} value={(value as SiteImage) ?? { stock: null, media: null }} onChange={onChange} media={media} onMediaAdded={onMediaAdded} />;
    case "icon":
      return <IconControl label={f.label} value={String(value ?? "Lightbulb")} onChange={onChange} />;
    case "words":
      return <WordsControl label={f.label} hint={f.hint} max={f.max} value={(value as string[]) ?? []} onChange={onChange} />;
    case "list":
      return <ListControl field={f} value={(value as Rec[]) ?? []} onChange={onChange} media={media} onMediaAdded={onMediaAdded} error={error} />;
  }
}

function LinkControl({ label, hint, value, onChange }: { label: string; hint?: string; value: { label: string; href: string }; onChange: (v: Value) => void }) {
  const known = LINK_TARGETS.some((t) => t.href === value.href);
  const [custom, setCustom] = useState(!known && value.href !== "");
  return (
    <fieldset className="rounded-lg border border-foreground/10 bg-surface/60 p-3">
      <legend className={`${labelCls} px-1`}>{label}</legend>
      <div className="grid gap-2">
        <input aria-label={`${label}: words on the button`} className={inputCls} placeholder="Words on the button" value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
        <select aria-label={`${label}: where it goes`} className={inputCls} value={custom ? "__custom" : value.href} onChange={(e) => {
          if (e.target.value === "__custom") { setCustom(true); return; }
          setCustom(false); onChange({ ...value, href: e.target.value });
        }}>
          {!known && !custom && <option value={value.href}>{value.href || "Choose where it goes"}</option>}
          {LINK_TARGETS.map((t) => <option key={t.href} value={t.href}>{t.label}</option>)}
          <option value="__custom">Another address…</option>
        </select>
        {custom && <input aria-label={`${label}: address`} className={inputCls} placeholder="https://… or /page" value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} />}
      </div>
      {hint && <p className="mt-1.5 text-[12px] text-muted-foreground">{hint}</p>}
    </fieldset>
  );
}

const stockThumb = (k: (typeof STOCK_PHOTOS)[number]) => PHOTOS[k].srcSet.split(" ")[0] || PHOTOS[k].src;

function ImageControl({ label, hint, value, onChange, media, onMediaAdded }: {
  label: string; hint?: string; value: SiteImage; onChange: (v: Value) => void; media: MediaItem[]; onMediaAdded: (m: MediaItem) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const current = value.media ? media.find((m) => m.id === value.media) : null;
  const src = current ? mediaUrl(current.id, "small") : value.stock ? stockThumb(value.stock) : null;
  const tile = (active: boolean) => `relative aspect-[4/3] overflow-hidden rounded-md border-2 transition ${active ? "border-accent ring-2 ring-accent/30" : "border-transparent hover:border-foreground/30"}`;

  const upload = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) { setErr("Choose a picture first."); return; }
    const fd = new FormData();
    fd.set("file", file); fd.set("alt", alt);
    setErr(null);
    start(async () => {
      const r = await builderUploadAction(fd);
      if (!r.ok) { setErr(r.error); return; }
      onMediaAdded(r.item);
      onChange({ stock: null, media: r.item.id });
      setAlt(""); if (fileRef.current) fileRef.current.value = "";
    });
  };

  return (
    <div>
      <p className={labelCls}>{label}</p>
      <button type="button" onClick={() => setOpen((o) => !o)} className="group flex w-full items-center gap-3 rounded-lg border border-foreground/15 bg-background p-2 text-left transition hover:border-accent">
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt="" className="size-full object-cover" /> : <ImageOff className="size-5 text-muted-foreground" aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{current ? current.alt : value.stock ? "Stand-in photograph" : "No picture"}</span>
          <span className="block text-[12px] text-muted-foreground">{current ? "From the picture library" : value.stock ? "Swap it for a real COSISS photo" : "Choose one"}</span>
        </span>
        <ChevronDown className={`size-4 text-muted-foreground transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {hint && <p className="mt-1.5 text-[12px] text-muted-foreground">{hint}</p>}
      {open && (
        <div className="mt-2 space-y-3 rounded-lg border border-foreground/10 bg-surface/60 p-3">
          {media.length > 0 && (
            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">Picture library</p>
              <div className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto">
                {media.map((m) => (
                  <button type="button" key={m.id} title={m.alt} className={tile(value.media === m.id)} onClick={() => onChange({ stock: null, media: m.id })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrl(m.id, "small")} alt={m.alt} className="size-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">Stand-in photographs</p>
            <div className="grid grid-cols-4 gap-1.5">
              {STOCK_PHOTOS.map((k) => (
                <button type="button" key={k} title={PHOTOS[k].alt} className={tile(!value.media && value.stock === k)} onClick={() => onChange({ stock: k, media: null })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={stockThumb(k)} alt={PHOTOS[k].alt} className="size-full object-cover" />
                </button>
              ))}
              <button type="button" className={`${tile(!value.media && !value.stock)} grid place-items-center bg-background text-[11px] font-semibold text-muted-foreground`} onClick={() => onChange({ stock: null, media: null })}>None</button>
            </div>
          </div>
          <div className="space-y-2 border-t border-foreground/10 pt-3">
            <p className="text-[12px] font-semibold text-muted-foreground">Upload a new picture</p>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label="Picture file" className="block w-full text-[13px] file:mr-3 file:h-8 file:cursor-pointer file:rounded-md file:border-0 file:bg-foreground file:px-3 file:text-[12px] file:font-semibold file:text-background" />
            <input className={inputCls} placeholder="Describe it, e.g. Students at the 2026 hackathon" aria-label="Describe the picture" value={alt} onChange={(e) => setAlt(e.target.value)} />
            <button type="button" disabled={busy} onClick={upload} className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-3 text-[13px] font-bold text-accent-foreground disabled:opacity-60">
              <Upload className="size-4" aria-hidden="true" /> {busy ? "Uploading…" : "Upload and use"}
            </button>
            {err && <p role="alert" className="text-[12px] font-semibold text-destructive">{err}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function IconControl({ label, value, onChange }: { label: string; value: string; onChange: (v: Value) => void }) {
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
        {ICONS.map((name) => {
          const Icon = ACTIVITY_ICONS[name];
          const on = value === name;
          return (
            <button type="button" role="radio" aria-checked={on} key={name} title={name} onClick={() => onChange(name)}
              className={`grid size-9 place-items-center rounded-md border transition ${on ? "border-accent bg-accent text-accent-foreground" : "border-foreground/15 hover:border-foreground/40"}`}>
              <Icon className="size-4" aria-hidden="true" /><span className="sr-only">{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WordsControl({ label, hint, max, value, onChange }: { label: string; hint?: string; max: number; value: string[]; onChange: (v: Value) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => { const w = draft.trim(); if (!w || value.length >= max) return; onChange([...value, w]); setDraft(""); };
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {value.map((w, i) => (
          <span key={`${w}-${i}`} className="inline-flex items-center gap-1 rounded-full border border-foreground/15 bg-background py-1 pl-3 pr-1 text-[13px] font-semibold">
            {w}
            <button type="button" aria-label={`Remove ${w}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid size-5 place-items-center rounded-full hover:bg-foreground/10">×</button>
          </span>
        ))}
      </div>
      {value.length < max && (
        <div className="mt-2 flex gap-2">
          <input className={inputCls} value={draft} placeholder="Add a word" aria-label="Add a word" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
          <button type="button" onClick={add} className="rounded-md border border-foreground/15 px-3 text-[13px] font-bold hover:border-accent">Add</button>
        </div>
      )}
      {hint && <p className="mt-1.5 text-[12px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ListControl({ field, value, onChange, media, onMediaAdded, error }: {
  field: Extract<Field, { type: "list" }>; value: Rec[]; onChange: (v: Value) => void; media: MediaItem[]; onMediaAdded: (m: MediaItem) => void; error?: string | null;
}) {
  const [open, setOpen] = useState<number | null>(value.length ? 0 : null);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d; if (j < 0 || j >= value.length) return;
    const next = [...value]; [next[i], next[j]] = [next[j], next[i]];
    onChange(next); setOpen(j);
  };
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <p className={labelCls.replace("mb-1.5 ", "")}>{field.label} <span className="font-normal normal-case tracking-normal text-muted-foreground">({value.length} of {field.max})</span></p>
      </div>
      <ol className="space-y-1.5">
        {value.map((item, i) => (
          <li key={i} className={`rounded-lg border bg-background ${open === i ? "border-accent/60 shadow-sm" : "border-foreground/12"}`}>
            <div className="flex items-center gap-1 pr-1">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left">
                <span className="grid size-5 shrink-0 place-items-center rounded bg-surface font-mono text-[11px]">{i + 1}</span>
                <span className="truncate text-[14px] font-semibold">{field.title(item, i)}</span>
              </button>
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-7 place-items-center rounded hover:bg-surface disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
              <button type="button" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="grid size-7 place-items-center rounded hover:bg-surface disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
              <button type="button" aria-label={`Remove ${field.noun}`} onClick={() => { onChange(value.filter((_, j) => j !== i)); setOpen(null); }} className="grid size-7 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" /></button>
            </div>
            {open === i && (
              <div className="border-t border-foreground/10 p-3">
                <FieldList fields={field.item} value={item} media={media} onMediaAdded={onMediaAdded}
                  error={error?.startsWith(`${field.k}.${i}.`) ? error.slice(`${field.k}.${i}.`.length) : null}
                  onChange={(k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)))} />
              </div>
            )}
          </li>
        ))}
      </ol>
      {value.length < field.max && (
        <button type="button" onClick={() => { onChange([...value, field.blank()]); setOpen(value.length); }}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-foreground/25 py-2.5 text-[13px] font-bold text-foreground/75 transition hover:border-accent hover:text-foreground">
          <Plus className="size-4" aria-hidden="true" /> Add {field.noun}
        </button>
      )}
    </div>
  );
}
