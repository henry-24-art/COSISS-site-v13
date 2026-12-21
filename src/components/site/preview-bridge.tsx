"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pageFromHash, setPage, usePage } from "../motion/page-store";
import { SECTIONS, type SectionId } from "../../lib/site/schema";

/** Messages between the builder and its preview frame (same origin only). */
export type ToPreview =
  | { type: "refresh" }
  | { type: "goto"; page: string; section?: SectionId | null }
  | { type: "select"; section: SectionId | null };
export type FromPreview =
  | { type: "ready" }
  | { type: "page"; page: string }
  | { type: "select"; section: SectionId };

/** Runs inside /site-preview. Clicking a section selects it in the builder; menu links switch pages without the
 *  wave; anything that would leave the preview (buttons, forms, other routes) is held so editing never navigates away.
 *  The builder asks it to refresh after each autosave, which re-renders the draft and keeps the page and scroll. */
export function PreviewBridge() {
  const router = useRouter();
  const page = usePage();

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("builder-preview");
    const post = (m: FromPreview) => window.parent?.postMessage(m, window.location.origin);
    const box = (kind: "hover" | "selected") => {
      const el = document.createElement("div");
      el.className = "builder-outline"; el.dataset.kind = kind;
      el.appendChild(document.createElement("span"));
      document.body.appendChild(el);
      return el;
    };
    const hoverBox = box("hover");
    const selBox = box("selected");
    const place = (b: HTMLElement, section: SectionId | null) => {
      const el = section ? document.querySelector<HTMLElement>(`[data-builder="${section}"]`) : null;
      if (!el) { b.removeAttribute("data-on"); return null; }
      const r = el.getBoundingClientRect();
      Object.assign(b.style, { left: `${r.left + window.scrollX}px`, top: `${r.top + window.scrollY}px`, width: `${r.width}px`, height: `${r.height}px` });
      (b.firstChild as HTMLElement).textContent = SECTIONS[section!]?.label ?? "";
      b.setAttribute("data-on", "");
      return el;
    };
    let hovered: SectionId | null = null;
    let selected: SectionId | null = null;
    const mark = (section: SectionId | null, scroll: boolean) => {
      const el = place(selBox, section);
      if (el && scroll) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const label = () => { place(selBox, selected); place(hoverBox, hovered && hovered !== selected ? hovered : null); };
    const onMove = (e: MouseEvent) => {
      const s = ((e.target as Element | null)?.closest?.("[data-builder]") as HTMLElement | null)?.dataset.builder as SectionId | undefined;
      hovered = s ?? null;
      place(hoverBox, hovered && hovered !== selected ? hovered : null);
    };

    const onMessage = (e: MessageEvent<ToPreview>) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== "object") return;
      const m = e.data;
      if (m.type === "refresh") router.refresh();
      if (m.type === "goto") {
        const id = pageFromHash(`#${m.page}`);
        window.history.replaceState(null, "", id === "home" ? "/site-preview" : `/site-preview#${id}`);
        setPage(id);
        selected = m.section ?? null;
        setTimeout(() => mark(selected, true), 80);
      }
      if (m.type === "select") { selected = m.section; mark(selected, true); }
    };

    // Window capture runs before the site's own wave-transition handler on the document.
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const a = t?.closest?.("a[href]") as HTMLAnchorElement | null;
      const section = t?.closest?.("[data-builder]") as HTMLElement | null;
      if (a) {
        e.preventDefault(); e.stopPropagation();
        let url: URL | null = null;
        try { url = new URL(a.href, window.location.href); } catch { /* ignore */ }
        if (url && url.origin === window.location.origin && url.pathname === "/site-preview" && !section) {
          const id = pageFromHash(url.hash);
          window.history.replaceState(null, "", url.pathname + url.hash);
          setPage(id);
          return;
        }
      }
      if (section) {
        if (!a && (t?.closest?.("button, input, select, textarea, label") ?? null)) e.preventDefault();
        const id = section.dataset.builder as SectionId;
        selected = id; mark(id, false);
        post({ type: "select", section: id });
      }
    };
    const onSubmit = (e: Event) => { e.preventDefault(); e.stopPropagation(); };

    window.addEventListener("message", onMessage);
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", onSubmit, true);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", () => { hovered = null; label(); });
    window.addEventListener("resize", label);
    window.addEventListener("scroll", label, { passive: true });
    const obs = new MutationObserver(() => label());
    obs.observe(document.getElementById("main") ?? document.body, { childList: true, subtree: true });
    label();
    post({ type: "ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", label);
      window.removeEventListener("scroll", label);
      hoverBox.remove(); selBox.remove();
      obs.disconnect();
    };
  }, [router]);

  useEffect(() => { window.parent?.postMessage({ type: "page", page } satisfies FromPreview, window.location.origin); }, [page]);

  return null;
}
