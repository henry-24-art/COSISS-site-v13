/** Maths and programming symbols that drift up, fade in and fade out behind the auth screens.
 *  Positions and timings are fixed lists (seeded), so server and browser render the same thing. */
const SYMBOLS = ["∑", "∫", "λ", "π", "√", "∞", "≠", "≤", "≥", "∂", "∆", "⊕", "∧", "∨", "¬", "∈", "∀", "∃", "→", "{ }", "</>", "[ ]", "&&", "||", "==", "=>", "0x1F", "01", "10", "O(n)", "n!", "f(x)", "i++", "#", "%", "<<", "~", "$"];

function rng(seed: number) { let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function FloatingSymbols({ className = "", seed = 1, count = 26 }: { className?: string; seed?: number; count?: number }) {
  const r = rng(seed * 7919);
  const items = Array.from({ length: count }, (_, i) => ({
    s: SYMBOLS[(i * 7 + seed) % SYMBOLS.length],
    left: Math.round(r() * 94),
    top: Math.round(10 + r() * 85),
    size: Math.round(18 + r() * 38),
    dur: (7 + r() * 8).toFixed(1),
    delay: (-r() * 14).toFixed(1),
    dx: Math.round(-40 + r() * 80),
    rot: Math.round(-25 + r() * 50),
  }));
  return (
    <div aria-hidden="true" className={`float-sym pointer-events-none absolute inset-0 overflow-hidden font-mono ${className}`}>
      {items.map((it, i) => (
        <span key={i} style={{ left: `${it.left}%`, top: `${it.top}%`, fontSize: it.size, animationDuration: `${it.dur}s`, animationDelay: `${it.delay}s`, ["--dx" as string]: `${it.dx}px`, ["--rot" as string]: `${it.rot}deg` }}>{it.s}</span>
      ))}
    </div>
  );
}
