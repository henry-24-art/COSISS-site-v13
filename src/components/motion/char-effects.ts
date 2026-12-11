"use client";

/** TEXT CHARACTER ANIMATIONS, ported from Codrops "Text Character Animations with GSAP" (MIT, see /credits).
 *  Two of the nineteen effects, rewritten as small functions that play once on one element and then put the
 *  plain text back (so resizing, copying and screen readers see ordinary text afterwards):
 *  - scramble: a block cursor types the line out with a few dim random guesses running ahead of it (01 Cursor Scramble)
 *  - telegram: only the content words arrive first, packed together; then the line opens out and the small
 *    words and punctuation drop into the gaps (03 Telegram) */

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

export type CharEffect = "scramble" | "telegram";
type Stop = () => void;

/* ---------------- 01 Cursor Scramble ---------------- */
const GLYPHS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>=+*";
const S = { letter: 0.045, shuffle: 0.05, guesses: 3, fade: 4, blink: 0.22, blinks: 2 };

function scramble(el: HTMLElement, delay: number, onDone: () => void): Stop {
  const split = SplitText.create(el, { type: "words, chars", wordsClass: "ct-word", charsClass: "ct-char" });
  const chars = split.chars as HTMLElement[];
  const total = chars.length;
  const typer = document.createElement("span");
  typer.className = "ct-typer";
  const guesses = document.createElement("span");
  guesses.className = "ct-guesses";
  const cursor = document.createElement("span");
  cursor.className = "ct-cursor";
  typer.append(guesses, cursor);
  el.append(typer);
  gsap.set(chars, { opacity: 0 });
  gsap.set(typer, { autoAlpha: 0 });

  const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  let stops: { x: number; y: number }[] = [];
  let head = 0;
  let glyphs = Array.from({ length: S.guesses }, pick);
  let lastShuffle = 0;
  const progress = { head: 0 };

  const measure = () => {
    const box = el.getBoundingClientRect();
    const rects = chars.map((c) => c.getBoundingClientRect());
    stops = rects.map((r) => ({ x: r.left - box.left, y: r.top - box.top }));
    const last = rects[rects.length - 1];
    if (last) stops.push({ x: last.right - box.left, y: last.top - box.top });
  };
  const place = () => { const s = stops[Math.min(head, total)] ?? { x: 0, y: 0 }; gsap.set(typer, { x: s.x, y: s.y }); };
  const render = () => {
    const h = Math.floor(progress.head);
    const now = gsap.ticker.time;
    const due = now - lastShuffle >= S.shuffle;
    if (h === head && !due) return;
    for (let i = Math.max(0, head - S.fade); i < Math.min(h, total); i++) chars[i].style.opacity = String(Math.min(1, (h - i) / S.fade));
    if (due) { glyphs = glyphs.map(pick); lastShuffle = now; }
    guesses.textContent = glyphs.slice(0, Math.min(S.guesses, Math.max(0, total - h))).join("");
    head = h;
    place();
  };
  const restore = () => { tl.kill(); typer.remove(); split.revert(); };

  measure();
  const end = delay + total * S.letter;
  const tl = gsap.timeline();
  tl.set(typer, { autoAlpha: 1 }, delay)
    .to(progress, { head: total + S.fade, duration: (total + S.fade) * S.letter, ease: "none", onUpdate: render }, delay);
  for (let i = 0; i < S.blinks; i++) {
    tl.set(cursor, { opacity: 0 }, end + S.blink * (2 * i + 1)).set(cursor, { opacity: 1 }, end + S.blink * (2 * i + 2));
  }
  tl.set(typer, { autoAlpha: 0 }, end + S.blink * (2 * S.blinks + 1)).call(() => { restore(); onDone(); });
  return restore;
}

/* ---------------- 03 Telegram ---------------- */
const SMALL = new Set(["a", "an", "the", "and", "or", "but", "of", "to", "in", "on", "at", "by", "for", "as", "if", "is", "are", "was", "were", "be", "it", "its", "your", "you", "with", "from", "into", "so", "no", "not", "that", "this", "then", "we", "our", "can", "what", "who", "here", "has", "have"]);
const PUNCT = /^[.,;:!?]$/;
const T = { letter: 0.015, word: 0.09, enter: 0.35, open: 0.12, slide: 0.65, slideStagger: 0.025, rise: 0.15, riseStagger: 0.015, punctuate: 0.3, drop: 0.1, land: 0.45 };

function telegram(el: HTMLElement, delay: number, onDone: () => void): Stop {
  const split = SplitText.create(el, { type: "words, chars", wordsClass: "ct-word", charsClass: "ct-char" });
  const words = (split.words as HTMLElement[]).map((w) => {
    const cs = [...w.querySelectorAll<HTMLElement>(".ct-char")];
    let end = cs.length;
    while (end > 0 && PUNCT.test(cs[end - 1].textContent ?? "")) end--;
    const letters = cs.slice(0, end);
    const punctuation = cs.slice(end);
    const isSmall = SMALL.has(letters.map((c) => c.textContent).join("").toLowerCase());
    w.classList.toggle("ct-small", isSmall);
    punctuation.forEach((c) => c.classList.add("ct-punct"));
    return { el: w, letters, punctuation, isSmall };
  });
  const content = words.filter((w) => !w.isSmall && w.letters.length);
  const small = words.filter((w) => w.isSmall).flatMap((w) => w.letters);
  const punctuation = words.flatMap((w) => w.punctuation);
  const all = split.chars as HTMLElement[];
  gsap.set(all, { opacity: 0 });
  el.classList.add("ct-packed");

  const slides: gsap.core.Timeline[] = [];
  const unpack = () => {
    const letters = content.flatMap((w) => w.letters);
    const measure = () => letters.map((l) => ({ x: l.getBoundingClientRect().left - Number(gsap.getProperty(l, "x")), y: (l.parentElement as HTMLElement).getBoundingClientRect().top }));
    const before = measure();
    el.classList.remove("ct-packed");
    const after = measure();
    const slide = gsap.timeline();
    letters.forEach((l, i) => slide.fromTo(l, { x: before[i].x - after[i].x, y: before[i].y - after[i].y }, { x: 0, y: 0, duration: T.slide, ease: "power3.inOut" }, Math.floor(i / 3) * T.slideStagger));
    slides.push(slide);
  };

  const tl = gsap.timeline({ delay });
  content.forEach((w, i) => tl.fromTo(w.letters, { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: T.enter, ease: "expo.out", stagger: T.letter }, i * T.word));
  const open = Math.max(0, content.length - 1) * T.word + T.open;
  tl.call(unpack, undefined, open);
  if (small.length) tl.fromTo(small, { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: T.land, ease: "power3.out", stagger: T.riseStagger }, open + T.rise);
  if (punctuation.length) tl.fromTo(punctuation, { opacity: 0, yPercent: -60 }, { opacity: 1, yPercent: 0, duration: T.land, ease: "power3.out", stagger: T.drop }, open + T.rise + T.punctuate);
  const restore = () => { tl.kill(); slides.forEach((s) => s.kill()); el.classList.remove("ct-packed"); split.revert(); };
  // Give the plain text back once the last letter has landed and the slide has finished.
  const slideEnd = open + T.slide + Math.ceil(content.flatMap((w) => w.letters).length / 3) * T.slideStagger;
  tl.call(() => { restore(); onDone(); }, undefined, Math.max(tl.duration(), slideEnd) + 0.1);
  return restore;
}

export function playCharEffect(el: HTMLElement, effect: CharEffect, delay: number, onDone: () => void): Stop {
  return effect === "telegram" ? telegram(el, delay, onDone) : scramble(el, delay, onDone);
}
