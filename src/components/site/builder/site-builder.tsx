"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import {
  ArrowLeft, Check, ChevronRight, CircleAlert, Eye, EyeOff, ExternalLink, GripVertical, History, Layers, Loader2,
  Menu as MenuIcon, Monitor, Palette, Redo2, RotateCcw, Smartphone, Tablet, Undo2, X,
} from "lucide-react";
import {
  PAGE_LABEL, SECTIONS, SECTION_IDS, THEMES, type SectionId, type SiteDoc, type SitePageId, type ThemeId,
} from "../../../lib/site/schema";
import type { MediaItem } from "../../../lib/content/types";
import {
  discardDraftAction, publishAction, restoreVersionAction, saveDraftAction, type BuilderStatus,
} from "../../../app/builder/actions";
import type { FromPreview, ToPreview } from "../preview-bridge";
import { FIELDS, LIVE } from "./fields";
import { FieldList, inputCls } from "./inspector";

/** WEBSITE BUILDER. Three panes, like a site builder: the site's pages and sections on the left, the live draft in
 *  the middle (the real site, rendered from the draft, in a device frame), and the selected section's settings on the
 *  right. Every change autosaves to the draft and refreshes the preview; nothing reaches visitors until Publish. */

type Device = "desktop" | "tablet" | "phone";
const DEVICE_W: Record<Device, number> = { desktop: 1440, tablet: 834, phone: 390 };
type Panel = "pages" | "theme" | "history";
type Sel = { page: SitePageId; section: SectionId | null };
type Save = "saved" | "pending" | "saving" | "error";

const sectionsOf = (page: SitePageId) => SECTION_IDS.filter((s) => SECTIONS[s].page === page);
const clock = (stamp: string | null) => (stamp ? stamp.slice(11, 16) : "");
const when = (stamp: string | null) => {
  if (!stamp) return "never";
  const d = new Date(`${stamp}:00Z`);
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
};

export function SiteBuilder({ initial, status: initialStatus, media: initialMedia, userName }: {
  initial: SiteDoc; status: BuilderStatus; media: MediaItem[]; userName: string;
}) {
  const [doc, setDoc] = useState(initial);
  const [past, setPast] = useState<SiteDoc[]>([]);
  const [future, setFuture] = useState<SiteDoc[]>([]);
  const lastKey = useRef<{ key: string; at: number } | null>(null);
  const [status, setStatus] = useState(initialStatus);
  const [media, setMedia] = useState(initialMedia);
  const [sel, setSel] = useState<Sel>({ page: "home", section: "hero" });
  const [panel, setPanel] = useState<Panel>("pages");
  const [device, setDevice] = useState<Device>("desktop");
  const [save, setSave] = useState<Save>("saved");
  const [error, setError] = useState<{ msg: string; path?: string } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [, start] = useTransition();
  const frame = useRef<HTMLIFrameElement>(null);
  // The draft as last saved: autosave runs only when the document really differs (also under Strict Mode's re-runs).
  const saved = useRef(JSON.stringify(initial));
  const docRef = useRef(doc);
  useLayoutEffect(() => { docRef.current = doc; }, [doc]);

  const send = useCallback((m: ToPreview) => frame.current?.contentWindow?.postMessage(m, window.location.origin), []);

  /* ---------- editing, with undo that groups quick typing into one step ---------- */
  const change = useCallback((next: SiteDoc, key: string) => {
    const now = Date.now();
    // Typing in one field within a second is one undo step; toggles and moves (keys ending "!") are always their own.
    const group = !key.endsWith("!") && lastKey.current && lastKey.current.key === key && now - lastKey.current.at < 1200;
    if (!group) setPast((p) => [...p.slice(-79), docRef.current]);
    lastKey.current = { key, at: now };
    setFuture([]);
    setDoc(next);
  }, []);
  const undo = useCallback(() => {
    setPast((p) => {
      if (!p.length) return p;
      setFuture((f) => [docRef.current, ...f]);
      setDoc(p[p.length - 1]);
      lastKey.current = null;
      return p.slice(0, -1);
    });
  }, []);
  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      setPast((p) => [...p, docRef.current]);
      setDoc(f[0]);
      lastKey.current = null;
      return f.slice(1);
    });
  }, []);

  /* ---------- autosave: 700 ms after the last change, then refresh the preview ---------- */
  useEffect(() => {
    const body = JSON.stringify(doc);
    if (body === saved.current) return;
    setSave("pending");
    const t = setTimeout(() => {
      setSave("saving");
      start(async () => {
        const r = await saveDraftAction(doc);
        if (!r.ok) { setSave("error"); setError({ msg: r.error, path: r.path }); return; }
        saved.current = body;
        setError(null); setStatus(r.status); setSave("saved");
        send({ type: "refresh" });
      });
    }, 700);
    return () => clearTimeout(t);
  }, [doc, send]);

  /* ---------- keyboard: undo, redo ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      const typing = (e.target as HTMLElement | null)?.matches?.("input, textarea");
      if (k === "z" && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if (k === "y" && !typing) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  /* ---------- the preview talks back: clicks select sections, menu clicks change page ---------- */
  const selRef = useRef(sel);
  useLayoutEffect(() => { selRef.current = sel; }, [sel]);
  useEffect(() => {
    const onMsg = (e: MessageEvent<FromPreview>) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (m?.type === "ready") send({ type: "goto", page: selRef.current.page, section: selRef.current.section });
      if (m?.type === "select" && SECTIONS[m.section]) { setSel({ page: SECTIONS[m.section].page, section: m.section }); setPanel("pages"); }
      if (m?.type === "page" && m.page !== selRef.current.page && (PAGE_LABEL as Record<string, string>)[m.page]) setSel({ page: m.page as SitePageId, section: null });
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [send]);

  const select = (page: SitePageId, section: SectionId | null) => {
    setSel({ page, section });
    send({ type: "goto", page, section });
  };

  /* ---------- canvas scale: the frame renders at the device's real width and is scaled to fit ---------- */
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 900, h: 700 });
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const width = DEVICE_W[device];
  const scale = Math.min(1, (box.w - 48) / width);
  const frameH = Math.max(400, (box.h - 70) / scale);

  /* ---------- publish, discard, restore ---------- */
  const [note, setNote] = useState("");
  const doPublish = () => start(async () => {
    const r = await publishAction(docRef.current, note);
    if (!r.ok) { setError({ msg: r.error, path: r.path }); return; }
    saved.current = JSON.stringify(docRef.current);
    setStatus(r.status); setPublishing(false); setNote(""); setSave("saved");
    setToast("Published. The website shows this version now.");
  });
  const load = (r: Awaited<ReturnType<typeof discardDraftAction>>, msg: string) => {
    if (!r.ok) { setError({ msg: r.error }); return; }
    setStatus(r.status);
    if (r.doc) { setPast((p) => [...p, docRef.current]); setFuture([]); saved.current = JSON.stringify(r.doc); setDoc(r.doc); }
    send({ type: "refresh" });
    setToast(msg);
  };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  const dirty = status.dirty || save !== "saved";
  const pageInfo = doc.pages.find((p) => p.id === sel.page)!;

  /* ---------- page list editing ---------- */
  const setPages = (pages: SiteDoc["pages"], key: string) => change({ ...doc, pages }, key);
  const [drag, setDrag] = useState<number | null>(null);
  const movePage = (from: number, to: number) => {
    if (from === to || to < 1 || from < 1) return; // Home stays first
    const pages = [...doc.pages];
    const [p] = pages.splice(from, 1);
    pages.splice(to, 0, p);
    setPages(pages, "order!");
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#ebe9e3] text-foreground">
      {/* ===================== TOP BAR ===================== */}
      <header className="on-dark flex h-14 shrink-0 items-center gap-3 border-b border-black/40 bg-[#111214] px-3 text-white">
        <Link href="/admin/website" className="inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-[13px] font-semibold text-white/75 hover:bg-white/10 hover:text-white">
          <ArrowLeft className="size-4" aria-hidden="true" /> Staff portal
        </Link>
        <span className="h-6 w-px bg-white/15" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate text-[14px] font-extrabold uppercase tracking-[0.12em]">Website builder</p>
        </div>
        <SaveBadge save={save} dirty={dirty} at={status.draftUpdatedAt} />

        <div className="mx-auto flex items-center rounded-lg bg-white/[0.07] p-1" role="radiogroup" aria-label="Preview size">
          {([["desktop", Monitor, "Computer"], ["tablet", Tablet, "Tablet"], ["phone", Smartphone, "Phone"]] as const).map(([d, Icon, label]) => (
            <button key={d} type="button" role="radio" aria-checked={device === d} onClick={() => setDevice(d)} title={label}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-bold transition ${device === d ? "bg-accent text-accent-foreground" : "text-white/70 hover:text-white"}`}>
              <Icon className="size-4" aria-hidden="true" /><span className="hidden lg:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <IconBtn label="Undo (Ctrl+Z)" disabled={!past.length} onClick={undo}><Undo2 className="size-4" /></IconBtn>
          <IconBtn label="Redo (Ctrl+Shift+Z)" disabled={!future.length} onClick={redo}><Redo2 className="size-4" /></IconBtn>
          <a href="/site-preview" target="_blank" rel="noreferrer" className="ml-1 hidden h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold text-white/80 hover:bg-white/10 hover:text-white md:inline-flex">
            <ExternalLink className="size-4" aria-hidden="true" /> Preview
          </a>
          <button type="button" onClick={() => setPublishing(true)} disabled={!dirty}
            className="ml-1 inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-[13px] font-extrabold uppercase tracking-[0.06em] text-accent-foreground transition hover:brightness-95 disabled:cursor-default disabled:bg-white/10 disabled:text-white/45">
            {dirty ? "Publish" : <><Check className="size-4" aria-hidden="true" /> Live</>}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ===================== LEFT: PAGES, THEME, HISTORY ===================== */}
        <nav aria-label="Builder" className="on-dark flex w-14 shrink-0 flex-col items-center gap-1 border-r border-black/10 bg-[#17191f] py-3">
          {([["pages", Layers, "Pages"], ["theme", Palette, "Theme"], ["history", History, "Versions"]] as const).map(([p, Icon, label]) => (
            <button key={p} type="button" onClick={() => setPanel(p)} aria-pressed={panel === p}
              className={`flex w-12 flex-col items-center gap-1 rounded-md py-2 text-[10px] font-bold uppercase tracking-wide transition ${panel === p ? "bg-white/10 text-accent" : "text-white/55 hover:text-white"}`}>
              <Icon className="size-5" aria-hidden="true" />{label}
            </button>
          ))}
        </nav>

        <aside className="flex w-[276px] shrink-0 flex-col border-r border-foreground/10 bg-background">
          {panel === "pages" && (
            <>
              <PanelHead title="Pages" note="Drag to change the menu order. Click a section to edit it, here or in the preview." />
              <ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
                {doc.pages.map((p, i) => {
                  const active = sel.page === p.id;
                  return (
                    <li key={p.id}
                      draggable={p.id !== "home"}
                      onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)}
                      onDragOver={(e) => { if (drag !== null && i > 0) e.preventDefault(); }}
                      onDrop={() => { if (drag !== null) movePage(drag, i); setDrag(null); }}
                      className={`mb-1 rounded-lg transition ${drag === i ? "opacity-40" : ""} ${active ? "bg-surface ring-1 ring-foreground/10" : ""}`}>
                      <div className="group flex items-center gap-1 py-1 pl-1 pr-1.5">
                        <span className={`grid size-6 place-items-center ${p.id === "home" ? "opacity-0" : "cursor-grab text-foreground/30 group-hover:text-foreground/60"}`} aria-hidden="true"><GripVertical className="size-4" /></span>
                        <button type="button" onClick={() => select(p.id, null)} className={`min-w-0 flex-1 truncate py-1.5 text-left text-[14px] font-bold ${p.enabled ? "" : "text-foreground/40 line-through"}`}>
                          {p.label || PAGE_LABEL[p.id]}
                        </button>
                        {p.id !== "home" && (
                          <>
                            <button type="button" title={p.inMenu ? "In the menu" : "Not in the menu"} aria-pressed={p.inMenu} aria-label={`${p.label}: show in the menu`}
                              onClick={() => setPages(doc.pages.map((x) => (x.id === p.id ? { ...x, inMenu: !x.inMenu } : x)), "menu!")}
                              className={`grid size-7 place-items-center rounded-md transition hover:bg-foreground/5 ${p.inMenu ? "text-foreground/70" : "text-foreground/25"}`}><MenuIcon className="size-3.5" /></button>
                            <button type="button" title={p.enabled ? "Page is on" : "Page is hidden"} aria-pressed={p.enabled} aria-label={`${p.label}: page is on`}
                              onClick={() => setPages(doc.pages.map((x) => (x.id === p.id ? { ...x, enabled: !x.enabled } : x)), "on!")}
                              className={`grid size-7 place-items-center rounded-md transition hover:bg-foreground/5 ${p.enabled ? "text-foreground/70" : "text-destructive"}`}>{p.enabled ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}</button>
                          </>
                        )}
                      </div>
                      {active && (
                        <ul className="pb-2 pl-8 pr-2">
                          {sectionsOf(p.id).map((s) => (
                            <li key={s}>
                              <button type="button" onClick={() => select(p.id, s)}
                                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition ${sel.section === s ? "bg-foreground text-background" : "text-foreground/75 hover:bg-foreground/5"}`}>
                                {SECTIONS[s].label}<ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ol>
            </>
          )}

          {panel === "theme" && (
            <>
              <PanelHead title="Theme" note="Colours for the whole public website. The member and staff portals keep theirs." />
              <div className="space-y-2 overflow-y-auto px-3 pb-4">
                {(Object.keys(THEMES) as ThemeId[]).map((id) => {
                  const t = THEMES[id];
                  const on = doc.theme === id;
                  return (
                    <button key={id} type="button" onClick={() => change({ ...doc, theme: id }, "theme!")} aria-pressed={on}
                      className={`w-full overflow-hidden rounded-xl border-2 text-left transition ${on ? "border-accent" : "border-foreground/10 hover:border-foreground/30"}`}>
                      <div className="flex h-16">
                        <span className="flex-[3]" style={{ background: t.band }} />
                        <span className="flex-[2]" style={{ background: t.primary }} />
                        <span className="flex-1" style={{ background: t.accent }} />
                      </div>
                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span><span className="block text-[14px] font-extrabold">{t.label}</span><span className="block text-[12px] text-muted-foreground">{t.note}</span></span>
                        {on && <Check className="size-4 text-accent" aria-hidden="true" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {panel === "history" && (
            <>
              <PanelHead title="Versions" note="Every publish is kept. Load one into the draft to look at it; it goes live only when you publish." />
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-4">
                <div className="rounded-lg border border-emerald-600/30 bg-emerald-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Live now</p>
                  <p className="mt-1 text-[14px] font-bold">{status.publishedAt ? when(status.publishedAt) : "The original design"}</p>
                  {status.publishedBy && <p className="text-[12px] text-muted-foreground">by {status.publishedBy}{status.publishedNote ? `: ${status.publishedNote}` : ""}</p>}
                </div>
                {status.dirty && (
                  <button type="button" onClick={() => { if (confirm("Throw away the draft and go back to what is live?")) start(async () => load(await discardDraftAction(), "Draft changes discarded.")); }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-destructive/40 py-2 text-[13px] font-bold text-destructive hover:bg-destructive/5">
                    <RotateCcw className="size-4" aria-hidden="true" /> Discard draft changes
                  </button>
                )}
                {status.history.map((v) => (
                  <div key={v.id} className="rounded-lg border border-foreground/10 p-3">
                    <p className="text-[14px] font-bold">{when(v.at)}</p>
                    <p className="text-[12px] text-muted-foreground">by {v.by}{v.note ? `: ${v.note}` : ""}</p>
                    <button type="button" onClick={() => start(async () => load(await restoreVersionAction(v.id), `Loaded the version from ${when(v.at)} into the draft.`))}
                      className="mt-2 text-[12px] font-bold text-primary hover:underline">Load into draft</button>
                  </div>
                ))}
                <div className="rounded-lg border border-dashed border-foreground/20 p-3">
                  <p className="text-[14px] font-bold">Original design</p>
                  <p className="text-[12px] text-muted-foreground">The words and pictures the site shipped with.</p>
                  <button type="button" onClick={() => start(async () => load(await restoreVersionAction("original"), "Loaded the original design into the draft."))}
                    className="mt-2 text-[12px] font-bold text-primary hover:underline">Load into draft</button>
                </div>
              </div>
            </>
          )}
        </aside>

        {/* ===================== CENTRE: THE CANVAS ===================== */}
        <section ref={stage} aria-label="Preview" className="relative min-w-0 flex-1 overflow-hidden"
          style={{ backgroundImage: "radial-gradient(rgb(23 25 31 / .09) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
          <div className="absolute left-1/2 top-5 origin-top -translate-x-1/2" style={{ width: width * scale }}>
            <div className="flex h-9 items-center gap-2 rounded-t-xl border border-b-0 border-black/10 bg-[#f8f7f4] px-3">
              <span className="flex gap-1.5" aria-hidden="true">{["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}</span>
              <span className="mx-auto truncate rounded-md bg-black/[0.05] px-3 py-1 font-mono text-[11px] text-foreground/60">
                /home{sel.page === "home" ? "" : `#${sel.page}`}{pageInfo.enabled ? "" : "  (hidden page)"}
              </span>
              <span className="font-mono text-[11px] text-foreground/45">{width}px</span>
            </div>
            <div className="overflow-hidden rounded-b-xl border border-black/10 bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,.35)]" style={{ height: frameH * scale }}>
              <iframe ref={frame} src="/site-preview" title="Draft of the website" className="block origin-top-left border-0"
                style={{ width, height: frameH, transform: `scale(${scale})` }} />
            </div>
          </div>
          {toast && (
            <div role="status" className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#111214] px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg">
              <Check className="size-4 text-accent" aria-hidden="true" />{toast}
              {toast.startsWith("Published") && <a href="/home" target="_blank" rel="noreferrer" className="ml-1 text-accent underline">Open the site</a>}
            </div>
          )}
        </section>

        {/* ===================== RIGHT: INSPECTOR ===================== */}
        <aside aria-label="Settings" className="flex w-[340px] shrink-0 flex-col border-l border-foreground/10 bg-background">
          {sel.section ? (
            <SectionInspector key={sel.section} section={sel.section} doc={doc} media={media} error={error}
              onBack={() => setSel({ page: sel.page, section: null })}
              onMediaAdded={(m) => setMedia((list) => [m, ...list])}
              onChange={(k, v) => change({ ...doc, [sel.section!]: { ...(doc[sel.section!] as object), [k]: v } } as SiteDoc, `${sel.section}.${k}`)} />
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <PanelHead title={pageInfo.label || PAGE_LABEL[sel.page]} note={sel.page === "home" ? "The first page visitors see. It is always on." : "Page settings"} />
              <div className="space-y-5 px-4 pb-6">
                {sel.page !== "home" && (
                  <>
                    <div>
                      <label htmlFor="page-label" className="mb-1.5 block text-[12px] font-bold uppercase tracking-[0.06em] text-foreground/70">Name in the menu</label>
                      <input id="page-label" className={inputCls} value={pageInfo.label} maxLength={30}
                        onChange={(e) => setPages(doc.pages.map((x) => (x.id === sel.page ? { ...x, label: e.target.value } : x)), `label-${sel.page}`)} />
                    </div>
                    <Toggle label="Page is on" note="Hidden pages disappear from the menu, and old links open Home instead." on={pageInfo.enabled}
                      onChange={(v) => setPages(doc.pages.map((x) => (x.id === sel.page ? { ...x, enabled: v } : x)), "on!")} />
                    <Toggle label="Show in the main menu" note="Off keeps the page reachable from buttons and links only." on={pageInfo.inMenu}
                      onChange={(v) => setPages(doc.pages.map((x) => (x.id === sel.page ? { ...x, inMenu: v } : x)), "menu!")} />
                  </>
                )}
                <div>
                  <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.06em] text-foreground/70">Sections on this page</p>
                  <div className="space-y-1.5">
                    {sectionsOf(sel.page).map((s) => (
                      <button key={s} type="button" onClick={() => select(sel.page, s)}
                        className="flex w-full items-center justify-between rounded-lg border border-foreground/12 px-3 py-3 text-left text-[14px] font-semibold transition hover:border-accent">
                        {SECTIONS[s].label}<ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* ===================== PUBLISH DIALOG ===================== */}
      {publishing && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="pub-title">
          <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 id="pub-title" className="text-[22px] font-extrabold tracking-tight">Publish to the website?</h2>
              <button type="button" aria-label="Close" onClick={() => setPublishing(false)} className="grid size-8 place-items-center rounded-md hover:bg-surface"><X className="size-4" /></button>
            </div>
            <p className="mt-2 text-[14px] text-muted-foreground">Visitors see the draft as soon as you publish. The version live now is kept under Versions, so you can bring it back.</p>
            <label htmlFor="pub-note" className="mt-5 mb-1.5 block text-[12px] font-bold uppercase tracking-[0.06em] text-foreground/70">What changed? (optional)</label>
            <input id="pub-note" className={inputCls} value={note} maxLength={140} autoFocus placeholder="New partner list and hero photo" onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") doPublish(); }} />
            {error && <p role="alert" className="mt-3 text-[13px] font-semibold text-destructive">{error.msg}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setPublishing(false)} className="h-10 rounded-md border border-foreground/15 px-4 text-[14px] font-bold hover:bg-surface">Not yet</button>
              <button type="button" onClick={doPublish} className="h-10 rounded-md bg-accent px-5 text-[14px] font-extrabold text-accent-foreground hover:brightness-95">Publish now</button>
            </div>
            <p className="mt-4 text-[12px] text-muted-foreground">Publishing as {userName}. It is written to the audit log.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionInspector({ section, doc, media, error, onBack, onChange, onMediaAdded }: {
  section: SectionId; doc: SiteDoc; media: MediaItem[]; error: { msg: string; path?: string } | null;
  onBack: () => void; onChange: (k: string, v: unknown) => void; onMediaAdded: (m: MediaItem) => void;
}) {
  const live = LIVE[section];
  const fieldErr = error?.path?.startsWith(`${section}.`) ? error.path.slice(section.length + 1) : null;
  return (
    <>
      <div className="border-b border-foreground/10 px-4 pb-3 pt-4">
        <button type="button" onClick={onBack} className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> {PAGE_LABEL[SECTIONS[section].page]} page
        </button>
        <h2 className="text-[20px] font-extrabold tracking-tight">{SECTIONS[section].label}</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {error && fieldErr !== null && (
          <p role="alert" className="mb-4 flex gap-2 rounded-lg bg-destructive/10 p-3 text-[13px] font-semibold text-destructive"><CircleAlert className="size-4 shrink-0" aria-hidden="true" />{error.msg}</p>
        )}
        {live && (
          <div className="mb-5 rounded-lg border border-primary/20 bg-primary/[0.05] p-3 text-[13px]">
            <p className="text-foreground/80">{live.what}</p>
            {live.links.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {live.links.map((l) => <Link key={l.href} href={l.href} className="font-bold text-primary hover:underline">{l.label} →</Link>)}
              </p>
            )}
          </div>
        )}
        <FieldList fields={FIELDS[section]} value={doc[section] as Record<string, unknown>} onChange={onChange} media={media} onMediaAdded={onMediaAdded} error={fieldErr} />
      </div>
    </>
  );
}

function PanelHead({ title, note }: { title: string; note?: string }) {
  return (
    <div className="px-4 pb-3 pt-4">
      <h2 className="text-[20px] font-extrabold tracking-tight">{title}</h2>
      {note && <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );
}

function Toggle({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-start justify-between gap-4 text-left">
      <span><span className="block text-[14px] font-bold">{label}</span>{note && <span className="mt-0.5 block text-[12px] text-muted-foreground">{note}</span>}</span>
      <span className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-accent" : "bg-foreground/20"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function IconBtn({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className="grid size-9 place-items-center rounded-md text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent">
      {children}
    </button>
  );
}

function SaveBadge({ save, dirty, at }: { save: Save; dirty: boolean; at: string | null }) {
  const [icon, text, tone] =
    save === "saving" || save === "pending" ? [<Loader2 key="l" className="size-3.5 animate-spin" />, "Saving draft…", "text-white/70"]
    : save === "error" ? [<CircleAlert key="e" className="size-3.5" />, "Not saved: see the settings panel", "text-red-300"]
    : dirty ? [<span key="d" className="size-2 rounded-full bg-accent" />, `Draft saved ${clock(at)}, not published`, "text-white/70"]
    : [<Check key="c" className="size-3.5" />, "Everything is live", "text-emerald-300"];
  return <span className={`hidden items-center gap-1.5 text-[12px] font-semibold md:inline-flex ${tone}`} aria-live="polite">{icon}{text}</span>;
}
