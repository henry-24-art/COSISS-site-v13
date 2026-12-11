"use client";

import { createElement, useEffect, useRef } from "react";
import type { CharEffect } from "./char-effects";

type Props = {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  effect?: CharEffect;
  className?: string;
  delay?: number;
  id?: string;
};

/** A heading or line whose characters animate in once, when it first comes into view.
 *  Screen readers get the plain text (the animated copy is aria-hidden). People who prefer reduced motion,
 *  and browsers where the script never runs, see the text straight away (a CSS fallback reveals it after 2s). */
export function CharText({ text, as = "span", effect = "scramble", className, delay = 0, id }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.dataset.ct = "done"; return; }
    el.dataset.ct = "armed";
    let stop: (() => void) | undefined;
    let cancelled = false;
    const run = async () => {
      const { playCharEffect } = await import("./char-effects");
      await document.fonts?.ready;
      if (cancelled) return;
      el.dataset.ct = "playing";
      stop = playCharEffect(el, effect, delay, () => { el.dataset.ct = "done"; });
    };
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); void run(); }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => { cancelled = true; io.disconnect(); stop?.(); };
  }, [text, effect, delay]);

  return createElement(as, { className, id },
    <span className="sr-only">{text}</span>,
    <span ref={ref} aria-hidden="true" data-ct="idle" data-ct-effect={effect} className="ct-root">{text}</span>,
  );
}
